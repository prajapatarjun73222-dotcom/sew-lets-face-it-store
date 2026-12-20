/**
 * One-off: replace the weekly timetable with the two Improvers classes on Monday 4 January 2027.
 *
 *   node src/seed/setJanuaryClasses.js          # dry run - shows what would change
 *   node src/seed/setJanuaryClasses.js --apply  # make the changes
 *
 * - Clears the weekly timetable so no further Mondays are generated automatically.
 * - Deletes upcoming class dates that have no bookings.
 * - Never touches dates that have bookings (cancel / refund those in Admin -> Classes).
 * - Creates (or updates) the two 4 Jan 2027 classes as one-off dates.
 */
import { assertEnv } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Setting from '../models/Setting.js';
import ClassSession from '../models/ClassSession.js';
import ClassBooking from '../models/ClassBooking.js';
import { ukLocalToUtc } from '../utils/ukTime.js';

assertEnv(['MONGODB_URI']);

const APPLY = process.argv.includes('--apply');

const NEW_CLASSES = [
  { time: [15, 30], note: 'Improvers class, 3.30pm-5.30pm' },
  { time: [18, 0], note: 'Improvers class, 6pm-8pm' },
];
const DATE = { year: 2027, month: 1, day: 4 };

async function run() {
  await connectDB();
  console.log(APPLY ? '*** APPLY MODE ***' : '--- DRY RUN (add --apply to make changes) ---');

  const settings = await Setting.getSingleton();
  console.log(`Current timetable: ${JSON.stringify(settings.classes.schedule)}`);
  console.log(`Price: £${settings.classes.regularPrice} (offer £${settings.classes.offerPrice}, active: ${settings.classes.offerActive})`);
  console.log(`Venue: ${settings.classes.venue}`);

  const now = new Date();
  const upcoming = await ClassSession.find({ startsAt: { $gt: now } }).sort({ startsAt: 1 });
  const bookedIds = new Set((await ClassBooking.distinct('session', { session: { $in: upcoming.map((s) => s._id) } })).map(String));

  const targets = NEW_CLASSES.map((c) => ({
    ...c,
    startsAt: ukLocalToUtc(DATE.year, DATE.month, DATE.day, c.time[0], c.time[1]),
  }));
  const targetTimes = new Set(targets.map((t) => t.startsAt.getTime()));

  const removable = [];
  const kept = [];
  for (const s of upcoming) {
    if (targetTimes.has(s.startsAt.getTime())) continue;
    const hasBookings = s.placesTaken > 0 || bookedIds.has(String(s._id));
    (hasBookings ? kept : removable).push(s);
  }

  console.log(`\nUpcoming dates found: ${upcoming.length}`);
  console.log(`To delete (no bookings): ${removable.length}`);
  removable.forEach((s) => console.log(`  - ${s.startsAt.toISOString()} (${s.source})`));
  if (kept.length) {
    console.log(`KEPT because they have bookings (${kept.length}) - cancel/refund these manually in Admin:`);
    kept.forEach((s) => console.log(`  ! ${s.startsAt.toISOString()} (${s.source}, ${s.placesTaken} places taken)`));
  }
  console.log('\nClasses to ensure:');
  targets.forEach((t) => console.log(`  + ${t.startsAt.toISOString()}  "${t.note}"`));

  if (!APPLY) return;

  settings.classes.schedule = [];
  await settings.save();

  if (removable.length) await ClassSession.deleteMany({ _id: { $in: removable.map((s) => s._id) }, placesTaken: 0 });

  for (const t of targets) {
    await ClassSession.findOneAndUpdate(
      { startsAt: t.startsAt },
      {
        $set: {
          source: 'extra',
          status: 'scheduled',
          note: t.note,
          durationMinutes: settings.classes.durationMinutes,
        },
        $setOnInsert: {
          startsAt: t.startsAt,
          capacity: settings.classes.capacity,
          placesTaken: 0,
        },
      },
      { upsert: true }
    );
  }
  console.log('\nDone. Timetable cleared, old unbooked dates deleted, 4 Jan 2027 classes in place.');
}

run()
  .catch((error) => {
    console.error('Failed:', error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);
