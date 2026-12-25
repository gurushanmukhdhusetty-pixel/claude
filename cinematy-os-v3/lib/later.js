// Things that happen at a set time: a nudge before a meeting, a reminder someone asked for, and the morning summary.
// A job only says what to look at. What it finds in the database when it runs decides whether anything is sent, so running one twice is harmless.
import { q } from './db';
import { push } from './push';
import { clock, everyone, isoDay, onDay, send } from './tell';
import * as R from './rules';

export const SOON = 10; // minutes before a meeting
const DAY = 864e5, AHEAD = 26 * 36e5, TOPIC = 'later';
const local = !!process.env.LOCAL_HTTP;
// Jobs for the next day are handed over straight away. Later ones wait for the daily round.
export async function plan(jobs) {
  const now = Date.now(), a = jobs.filter((j) => j.at - now < AHEAD).map((j) => ({ payload: j, wait: Math.max(0, Math.ceil((j.at - now) / 1000)) }));
  if (!a.length) return;
  if (local) { for (const { payload, wait } of a) setTimeout(() => work(payload).catch((e) => console.error(e)), wait * 1000); return; }
  const { QueueClient } = await import('@vercel/queue'), c = new QueueClient({ region: 'sin1' });
  await Promise.all(a.map(({ payload, wait }) => c.send(TOPIC, payload, { delaySeconds: wait, retentionSeconds: wait + DAY / 1000 }).catch((e) => console.error('later', e.message))));
}
export const meetingJob = (m) => ({ k: 'meeting', id: m.id, at: new Date(m.at) - SOON * 6e4 });
export const taskJob = (r) => ({ k: 'task', id: r.id, at: +new Date(r.at) });

export const noticeJob = (n) => ({ k: 'notice', id: n.id, at: +new Date(n.at) });

const JOBS = {
  // A founder's message to the whole team. It is marked as sent first, so it can't go out twice.
  async notice({ id }) {
    const [n] = await q(`UPDATE v3_notices SET sent_at = now() WHERE id = $1 AND sent_at IS NULL AND NOT gone AND at < now() + interval '45 seconds' RETURNING *`, [id]);
    if (n) await send({ id: n.by, out: [{ to: () => true, kind: 'notice', title: n.title, text: n.text, link: `/?notice=${n.id}` }] });
  },
  async meeting({ id }) {
    const [m] = await q(`UPDATE v3_meetings SET reminded = at WHERE id = $1 AND NOT gone AND reminded IS DISTINCT FROM at AND at < now() + interval '${SOON} minutes 45 seconds' AND at > now() - interval '3 minutes' RETURNING *`, [id]);
    if (!m) return;
    const min = Math.max(0, Math.round((new Date(m.at) - Date.now()) / 6e4));
    await send({ out: [{ to: (p) => m.people.includes(p.id) && m.answers[p.id] !== 'no', kind: 'meet', title: min > 0 ? `${m.title} starts in ${min} min` : `${m.title} is starting`, text: [clock(m.at), m.place, m.link && 'Tap to open it and join'].filter(Boolean).join(' · '), link: `/meetings/${m.id}`, ttl: 1800 }] });
  },
  async task({ id }) {
    const [r] = await q(`UPDATE v3_reminders SET sent_at = now() WHERE id = $1 AND sent_at IS NULL AND at < now() + interval '45 seconds' RETURNING *`, [id]);
    if (!r) return;
    const [t] = await q('SELECT t.*, e.date FROM v3_tasks t LEFT JOIN v3_events e ON e.id = t.event_id WHERE t.id = $1 AND NOT t.gone AND t.done_at IS NULL', [r.task_id]);
    if (!t) return;
    await send({ out: [{ to: [r.person_id], kind: 'remind', title: t.text, text: t.due ? `Your reminder · due ${onDay(t.due)}` : 'Your reminder', link: `/?task=${t.id}` }] });
  },
  // One message in the morning, only to people who have something on.
  async morning({ day }) {
    if (day !== isoDay(Date.now())) return;
    if (!(await q("INSERT INTO v3_settings (key, value) VALUES ('morning', $1) ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE v3_settings.value <> excluded.value RETURNING key", [JSON.stringify(day)])).length) return;
    const tasks = await q("SELECT t.* FROM v3_tasks t LEFT JOIN v3_events e ON e.id = t.event_id WHERE NOT t.gone AND t.done_at IS NULL AND t.due <= $1::date + 1 AND (e.id IS NULL OR (NOT e.gone AND e.status IN ('on', 'asked')))", [day]);
    const meets = await q("SELECT * FROM v3_meetings WHERE NOT gone AND (at AT TIME ZONE 'Asia/Kolkata')::date = $1::date ORDER BY at", [day]), tomorrow = isoDay(Date.now() + DAY), to = {};
    for (const p of await everyone()) {
      if (p.mute.includes('morning')) continue;
      const mine = p.away ? [] : tasks.filter((t) => R.onTask(p, t)), late = mine.filter((t) => t.due < day), now = mine.filter((t) => t.due === day), next = mine.filter((t) => t.due === tomorrow), m = meets.filter((x) => x.people.includes(p.id) && x.answers[p.id] !== 'no');
      const line = [now.length && `${now.length} due today`, late.length && `${late.length} late`, next.length && `${next.length} due tomorrow`].filter(Boolean).join(' · ');
      const names = [...m.map((x) => `${clock(x.at)} ${x.title}`), ...now.map((t) => t.text), ...late.map((t) => t.text)].slice(0, 3);
      if (line || m.length) to[p.id] = { title: line || `${m.length} meeting${m.length > 1 ? 's' : ''} today`, body: names.join('\n'), url: '/', tag: 'morning', ttl: 36000 };
    }
    await push(to);
  },
};
export const work = (j) => (Object.hasOwn(JOBS, j?.k) ? JOBS[j.k](j) : undefined);

// Runs once a day, early in the morning: hands over the day's jobs and sets up the next one of every repeating meeting.
export async function daily() {
  // One step: the old one stops repeating and the next one appears, or neither happens.
  const again = await q(`WITH o AS (SELECT id, every, CASE every WHEN 'week' THEN interval '7 days' WHEN 'two' THEN interval '14 days' ELSE interval '1 month' END step FROM v3_meetings WHERE every <> '' AND NOT gone AND at + minutes * interval '1 minute' < now() FOR UPDATE),
    x AS (UPDATE v3_meetings m SET every = '' FROM o WHERE m.id = o.id RETURNING m.*, o.every again, o.step)
    INSERT INTO v3_meetings (id, title, at, minutes, place, link, agenda, people, open, every, event_id, space_id, created_by)
    SELECT gen_random_uuid(), title, (SELECT min(y) FROM generate_series(at + step, now() + interval '62 days', step) y WHERE y > now()), minutes, place, link, agenda, people, open, again, event_id, space_id, created_by FROM x RETURNING id`);
  await q("DELETE FROM v3_alerts WHERE at < now() - interval '90 days'");
  const meets = await q("SELECT id, at FROM v3_meetings WHERE NOT gone AND reminded IS DISTINCT FROM at AND at > now() AND at < now() + interval '27 hours'"), own = await q("SELECT id, at FROM v3_reminders WHERE sent_at IS NULL AND at < now() + interval '27 hours'"), told = await q("SELECT id, at FROM v3_notices WHERE sent_at IS NULL AND NOT gone AND at > now() - interval '12 hours' AND at < now() + interval '27 hours'");
  const day = isoDay(Date.now());
  await plan([...meets.map(meetingJob), ...own.map(taskJob), ...told.map(noticeJob), { k: 'morning', day, at: Date.parse(day + 'T08:30:00+05:30') }]);
  return { meetings: meets.length, reminders: own.length, again: again.length };
}

// Asks everyone with open work to bring it up to date. Once an hour at most, and says only how many people it was for.
export async function nudge() {
  if (!(await q("INSERT INTO v3_settings (key, value) VALUES ('nudge', to_jsonb(extract(epoch FROM now()))) ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE (v3_settings.value)::text::float8 < extract(epoch FROM now()) - 3600 RETURNING key")).length) return null;
  const day = isoDay(Date.now()), out = [], tasks = await q("SELECT t.* FROM v3_tasks t LEFT JOIN v3_events e ON e.id = t.event_id WHERE NOT t.gone AND t.done_at IS NULL AND (e.id IS NULL OR (NOT e.gone AND e.status IN ('on', 'asked')))");
  for (const p of await everyone()) {
    const mine = p.away ? [] : tasks.filter((t) => R.onTask(p, t)), late = mine.filter((t) => t.due && t.due < day).length;
    if (mine.length) out.push({ to: [p.id], kind: 'remind', title: 'Please update your tasks', text: `${mine.length} open${late ? `, ${late} late` : ''}. Tick what’s done, fix the dates, and say if you’re stuck.`, link: '/' });
  }
  await send({ out });
  const [{ n }] = await q("SELECT count(DISTINCT d.person_id)::int n FROM v3_push d JOIN v3_people p ON p.id = d.person_id WHERE d.person_id = ANY($1::uuid[]) AND NOT ('remind' = ANY(p.mute))", [out.map((o) => o.to[0])]);
  return { people: out.length, phones: n };
}

// Everything a change set in motion, once the person has had their answer.
export async function flush(u) {
  const jobs = u.due || [], then = u.then || []; u.due = []; u.then = [];
  await Promise.all([send(u), plan(jobs), ...then.map((f) => f())].map((x) => x.catch((e) => console.error(e))));
}
