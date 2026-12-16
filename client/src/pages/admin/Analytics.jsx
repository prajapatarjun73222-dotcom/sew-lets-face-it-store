import { useMemo, useState } from 'react';
import { BarChart3, Eye, Smartphone, Monitor, Tablet, Users } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { PageHeader, Card } from '../../components/admin/AdminUI';
import { PageLoader } from '../../components/ui/Spinner';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';

const RANGES = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' },
];

const RANGE_HINTS = {
  today: 'Today only',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all: 'All time',
};

function formatNumber(n) {
  return new Intl.NumberFormat('en-GB').format(n || 0);
}

function formatDayLabel(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T12:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function BarChart({ series }) {
  const max = Math.max(1, ...series.map((d) => d.views));
  if (!series.length) {
    return <p className="px-5 py-10 text-center text-sm text-muted">No page views in this period yet.</p>;
  }

  return (
    <div className="px-5 py-5">
      <div className="flex h-40 items-end gap-1 sm:gap-1.5">
        {series.map((day) => {
          const height = Math.max(day.views ? 8 : 2, Math.round((day.views / max) * 100));
          return (
            <div key={day.date} className="group relative flex min-w-0 flex-1 flex-col items-center justify-end">
              <div
                className="w-full rounded-t-sm bg-terracotta/80 transition-colors group-hover:bg-terracotta"
                style={{ height: `${height}%` }}
                title={`${formatDayLabel(day.date)}: ${day.views} views, ${day.visitors} visitors`}
              />
              <span className="pointer-events-none absolute -top-7 hidden rounded bg-charcoal px-1.5 py-0.5 text-[10px] text-cream group-hover:block">
                {day.views}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-muted sm:text-xs">
        <span>{formatDayLabel(series[0]?.date)}</span>
        <span>{formatDayLabel(series[series.length - 1]?.date)}</span>
      </div>
    </div>
  );
}

function RankList({ items, empty, labelKey, valueKey = 'views' }) {
  if (!items?.length) {
    return <p className="px-5 py-8 text-center text-sm text-muted">{empty}</p>;
  }

  const max = Math.max(1, ...items.map((item) => item[valueKey] || 0));

  return (
    <ul className="divide-y divide-beige">
      {items.map((item) => (
        <li key={item[labelKey]} className="px-5 py-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium text-charcoal" title={item[labelKey]}>
              {item.title ? (
                <>
                  <span className="block truncate">{item.title.replace(/\s*[|·].*$/, '').trim() || item[labelKey]}</span>
                  <span className="block truncate text-xs font-normal text-muted">{item[labelKey]}</span>
                </>
              ) : (
                item[labelKey]
              )}
            </span>
            <span className="shrink-0 tabular-nums text-muted">{formatNumber(item[valueKey])}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-beige">
            <div
              className="h-full rounded-full bg-sage/80"
              style={{ width: `${Math.round(((item[valueKey] || 0) / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Analytics() {
  const [range, setRange] = useState('30d');
  const { data, loading, error, reload } = useApi('/admin/analytics', { params: { range } });

  const deviceRows = useMemo(() => {
    const devices = data?.devices || {};
    const total = Object.values(devices).reduce((sum, n) => sum + n, 0) || 1;
    return [
      { key: 'desktop', label: 'Desktop', Icon: Monitor, views: devices.desktop || 0 },
      { key: 'mobile', label: 'Mobile', Icon: Smartphone, views: devices.mobile || 0 },
      { key: 'tablet', label: 'Tablet', Icon: Tablet, views: devices.tablet || 0 },
    ].map((row) => ({ ...row, pct: Math.round((row.views / total) * 100) }));
  }, [data]);

  if (loading && !data) return <PageLoader />;
  if (error && !data) {
    return (
      <Alert type="error" title="Couldn't load analytics" action={<button onClick={reload} className="text-sm underline">Retry</button>}>
        {error}
      </Alert>
    );
  }

  const summary = data?.summary || {};
  const cards = [
    { label: 'Page views', value: summary.pageViews, Icon: Eye, hint: RANGE_HINTS[range] || 'Selected range' },
    { label: 'Visitors', value: summary.visitors, Icon: Users, hint: range === 'today' ? 'Unique sessions today' : 'Unique sessions in range' },
    { label: 'Today’s views', value: summary.todayViews, Icon: BarChart3, hint: 'Since midnight UTC' },
    { label: 'Today’s visitors', value: summary.todayVisitors, Icon: Users, hint: 'Unique sessions today' },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Basic website traffic for your storefront."
        actions={
          <div className="flex flex-wrap gap-2">
            {RANGES.map((r) => (
              <Button
                key={r.value}
                type="button"
                size="sm"
                variant={range === r.value ? 'primary' : 'outline'}
                onClick={() => setRange(r.value)}
              >
                {r.label}
              </Button>
            ))}
          </div>
        }
      />

      {error && (
        <Alert type="error" className="mb-4" action={<button onClick={reload} className="text-sm underline">Retry</button>}>
          {error}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, Icon, hint }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">{label}</p>
              <Icon className="size-5 text-terracotta" strokeWidth={1.5} aria-hidden />
            </div>
            <p className="mt-3 font-serif text-4xl text-charcoal">{formatNumber(value)}</p>
            {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="border-b border-beige px-5 py-4">
            <h2 className="text-2xl">Views over time</h2>
            <p className="mt-0.5 text-xs text-muted">Daily page views in the selected range</p>
          </div>
          {range === 'all' ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              Daily chart is available for Today, 7, 30, or 90 day ranges.
            </p>
          ) : range === 'today' ? (
            <div className="px-5 py-8 text-center">
              <p className="font-serif text-4xl text-charcoal">{formatNumber(summary.pageViews)}</p>
              <p className="mt-2 text-sm text-muted">
                page views today · {formatNumber(summary.visitors)} unique visitors
              </p>
            </div>
          ) : (
            <BarChart series={data?.series || []} />
          )}
        </Card>

        <Card>
          <div className="border-b border-beige px-5 py-4">
            <h2 className="text-2xl">Devices</h2>
          </div>
          <ul className="divide-y divide-beige">
            {deviceRows.map(({ key, label, Icon, views, pct }) => (
              <li key={key} className="flex items-center gap-3 px-5 py-4">
                <Icon className="size-4 text-sage" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-sm">
                    <span>{label}</span>
                    <span className="text-muted">
                      {formatNumber(views)} · {pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-beige">
                    <div className="h-full rounded-full bg-forest/70" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <div className="border-b border-beige px-5 py-4">
            <h2 className="text-2xl">Top pages</h2>
          </div>
          <RankList items={data?.topPages || []} empty="No pages viewed yet." labelKey="path" />
        </Card>

        <Card>
          <div className="border-b border-beige px-5 py-4">
            <h2 className="text-2xl">Top referrers</h2>
          </div>
          <RankList
            items={data?.topReferrers || []}
            empty="No external referrers yet (direct visits aren’t listed)."
            labelKey="source"
          />
        </Card>
      </div>

      <p className="mt-6 text-xs text-muted">
        Tracking starts after this update is live. Admin pages are not counted. Visitors are counted by browser session.
      </p>
    </>
  );
}
