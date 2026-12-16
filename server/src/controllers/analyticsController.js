import PageView from '../models/PageView.js';

const BOT_RE =
  /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|phantom|selenium|wget|curl|python-requests|httpclient/i;

function detectDevice(ua = '') {
  const value = String(ua);
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(value)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android.*Mobile|BlackBerry|IEMobile|Opera Mini/i.test(value)) return 'mobile';
  if (value) return 'desktop';
  return 'unknown';
}

function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function daysAgo(n) {
  const d = startOfDay();
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

function parseRange(range) {
  const value = String(range || '30d').toLowerCase();
  if (value === 'today' || value === '1d') return { key: 'today', since: startOfDay(), days: 1 };
  if (value === '7d') return { key: '7d', since: daysAgo(6), days: 7 };
  if (value === '90d') return { key: '90d', since: daysAgo(89), days: 90 };
  if (value === 'all') return { key: 'all', since: null, days: null };
  return { key: '30d', since: daysAgo(29), days: 30 };
}

function referrerHost(referrer) {
  const value = String(referrer || '').trim();
  if (!value) return '';
  try {
    return new URL(value).hostname.replace(/^www\./, '') || value.slice(0, 80);
  } catch {
    return value.slice(0, 80);
  }
}

function emptyDeviceCounts() {
  return { desktop: 0, mobile: 0, tablet: 0, unknown: 0 };
}

export async function trackPageView(req, res) {
  const ua = String(req.get('user-agent') || '').slice(0, 400);
  if (BOT_RE.test(ua)) {
    return res.status(204).end();
  }

  const path = String(req.body.path || '').trim().slice(0, 300);
  if (!path.startsWith('/') || path.startsWith('/admin')) {
    return res.status(204).end();
  }

  const sessionId = String(req.body.sessionId || '').trim().slice(0, 64);
  if (!sessionId || sessionId.length < 8) {
    return res.status(204).end();
  }

  await PageView.create({
    path,
    title: String(req.body.title || '').trim().slice(0, 200),
    referrer: String(req.body.referrer || '').trim().slice(0, 500),
    sessionId,
    device: detectDevice(ua),
    userAgent: ua,
  });

  res.status(204).end();
}

export async function getAnalytics(req, res) {
  const { key, since, days } = parseRange(req.query.range);
  const match = since ? { createdAt: { $gte: since } } : {};

  const [totals, uniqueAgg, byDay, topPages, rawReferrers, devices, todayViews, todayUniqueAgg] =
    await Promise.all([
      PageView.countDocuments(match),
      PageView.aggregate([{ $match: match }, { $group: { _id: '$sessionId' } }, { $count: 'count' }]),
      since
        ? PageView.aggregate([
            { $match: match },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                views: { $sum: 1 },
                visitors: { $addToSet: '$sessionId' },
              },
            },
            { $project: { date: '$_id', views: 1, visitors: { $size: '$visitors' }, _id: 0 } },
            { $sort: { date: 1 } },
          ])
        : Promise.resolve([]),
      PageView.aggregate([
        { $match: match },
        { $group: { _id: '$path', views: { $sum: 1 }, title: { $last: '$title' } } },
        { $sort: { views: -1 } },
        { $limit: 10 },
        { $project: { path: '$_id', views: 1, title: 1, _id: 0 } },
      ]),
      PageView.aggregate([
        { $match: { ...match, referrer: { $nin: ['', null] } } },
        { $group: { _id: '$referrer', views: { $sum: 1 } } },
        { $sort: { views: -1 } },
        { $limit: 40 },
      ]),
      PageView.aggregate([
        { $match: match },
        { $group: { _id: '$device', views: { $sum: 1 } } },
      ]),
      PageView.countDocuments({ createdAt: { $gte: startOfDay() } }),
      PageView.aggregate([
        { $match: { createdAt: { $gte: startOfDay() } } },
        { $group: { _id: '$sessionId' } },
        { $count: 'count' },
      ]),
    ]);

  const deviceCounts = emptyDeviceCounts();
  for (const row of devices) {
    if (row._id && Object.prototype.hasOwnProperty.call(deviceCounts, row._id)) {
      deviceCounts[row._id] = row.views;
    }
  }

  let series = byDay;
  if (since && days) {
    const map = new Map(byDay.map((d) => [d.date, d]));
    series = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = daysAgo(i);
      const keyDate = d.toISOString().slice(0, 10);
      const row = map.get(keyDate);
      series.push({
        date: keyDate,
        views: row?.views || 0,
        visitors: row?.visitors || 0,
      });
    }
  }

  const referrerMap = new Map();
  for (const row of rawReferrers) {
    const source = referrerHost(row._id) || '(unknown)';
    referrerMap.set(source, (referrerMap.get(source) || 0) + row.views);
  }
  const topReferrers = [...referrerMap.entries()]
    .map(([source, views]) => ({ source, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);

  res.json({
    range: key,
    summary: {
      pageViews: totals,
      visitors: uniqueAgg[0]?.count || 0,
      todayViews,
      todayVisitors: todayUniqueAgg[0]?.count || 0,
    },
    series,
    topPages,
    topReferrers,
    devices: deviceCounts,
  });
}
