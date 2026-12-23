// Docs and sheets. They are opened one at a time and saved in small pieces, so writing stays light.
import { q } from './db';
import { no, DENY, isId, row, parentOk } from './ops';
import { apply } from './sheet';
import * as R from './rules';
import { short, tell } from './tell';

const KEEP = 40, LONG = 200000, FULL = 'This one is full. Start a second one for the rest.';
export async function open(u, id) {
  const f = await row('v3_files', id);
  if (f.gone) no('This was deleted.');
  if (!(await parentOk(u, f))) no(DENY);
  return f;
}
const face = (f) => ({ id: f.id, kind: f.kind, rev: f.rev, updated_at: f.updated_at, updated_by: f.updated_by, ...(f.kind === 'sheet' ? { data: f.data } : { body: f.body }) });
export async function read(u, { id, history, version }) {
  const f = await open(u, id);
  if (version) { const [v] = await q('SELECT id, at, by, body, data FROM v3_versions WHERE file_id = $1 AND id = $2', [f.id, /^\d{1,15}$/.test(version) ? version : 0]); return v || no('That version is no longer kept.'); }
  if (history) return { versions: await q('SELECT id, at, by FROM v3_versions WHERE file_id = $1 ORDER BY id DESC', [f.id]) };
  return face(f);
}
// Keeps how it was before: when someone else starts writing, and about every ten minutes while one person does.
async function keep(u, f, always) {
  if (f.kind === 'doc' && !f.body.trim()) return;
  const [v] = await q("SELECT 1 FROM v3_versions WHERE file_id = $1 AND at > now() - interval '10 minutes' LIMIT 1", [f.id]);
  if (!always && v && f.updated_by === u.id) return;
  if (!always && !v && f.updated_by === u.id && Date.now() - new Date(f.created_at) < 6e5) return;
  await q('INSERT INTO v3_versions (file_id, at, by, body, data) SELECT id, updated_at, updated_by, body, data FROM v3_files WHERE id = $1 AND rev = $2', [f.id, f.rev]);
  await q('DELETE FROM v3_versions WHERE file_id = $1 AND id NOT IN (SELECT id FROM v3_versions WHERE file_id = $1 ORDER BY id DESC LIMIT $2)', [f.id, KEEP]);
}
const put = async (u, f, k, v) => (await q(`UPDATE v3_files SET ${k} = $3, rev = rev + 1, updated_at = clock_timestamp(), updated_by = $4 WHERE id = $1 AND rev = $2 AND NOT gone RETURNING rev, updated_at`, [f.id, f.rev, v, u.id]))[0];

const OPS = {
  // Only the changed part of a doc is sent. If someone else saved first, the screen gets their text, joins the two, and tries again.
  async text(u, f, { rev, from, cut, text }) {
    if (f.kind !== 'doc') no(DENY);
    if (rev !== f.rev) return { stale: true, ...face(f) };
    if (![from, cut].every((n) => Number.isInteger(n) && n >= 0) || from + cut > f.body.length || typeof text !== 'string') no('That didn’t save. Try again.');
    const body = (f.body.slice(0, from) + text + f.body.slice(from + cut)).replace(/\0/g, '');
    if (body.length > LONG) no(FULL);
    if (body === f.body) return { rev: f.rev };
    await keep(u, f);
    return (await put(u, f, 'body', body)) || { stale: true, ...face(await open(u, f.id)) };
  },
  async sheet(u, f, { rev, steps }) {
    if (f.kind !== 'sheet') no(DENY);
    if (!Array.isArray(steps) || steps.length > 3000 || steps.some((s) => !s || typeof s !== 'object')) no('That’s too much at once. Paste it in smaller parts.');
    for (let n = 0; n < 6; n++) {
      const data = apply(f.data, steps), s = JSON.stringify(data);
      if (s.length > 1500000) no(FULL);
      if (!n) await keep(u, f);
      const r = await put(u, f, 'data', s);
      if (r) return r.rev === rev + 1 ? r : { ...r, data };
      f = await open(u, f.id);
    }
    no('Lots of people are in this sheet right now. Try again.');
  },
  async tag(u, f, { who }) {
    const [p] = isId(who) ? await q('SELECT id FROM v3_people WHERE id = $1 AND NOT gone', [who]) : [];
    if (!p) no('That person is no longer on the team.');
    await q('UPDATE v3_files SET tagged = tagged || $2::jsonb WHERE id = $1', [f.id, JSON.stringify({ [who]: { at: new Date().toISOString(), by: u.id } })]);
    const [e, sp] = [f.event_id && (await row('v3_events', f.event_id)), f.space_id && (await row('v3_spaces', f.space_id))];
    tell(u, (x) => x.id === who && (e ? R.seesEvent(x, e) : R.inSpace(x, sp)), 'talk', `${u.name.split(' ')[0]} tagged you in ${short(f.title, 70) || `an untitled ${f.kind}`}`, `/files/${f.id}`);
    return {};
  },
  async restore(u, f, { version }) {
    const v = await read(u, { id: f.id, version: String(version) });
    await keep(u, f, true);
    return (await put(u, f, f.kind === 'sheet' ? 'data' : 'body', f.kind === 'sheet' ? JSON.stringify(v.data) : v.body)) ? face(await open(u, f.id)) : no('Someone is changing this right now. Try again.');
  },
};
export async function change(u, b) {
  const f = Object.hasOwn(OPS, b.op) ? OPS[b.op] : no('Unknown action.');
  if (u.must_change) no('Set your own password first.');
  return f(u, await open(u, b.id), b);
}
