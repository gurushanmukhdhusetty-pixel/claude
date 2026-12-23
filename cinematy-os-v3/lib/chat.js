// The core team's chat, straight from the database and never more than one page of it.
import { PERSON, q } from './db';
import * as R from './rules';

export const PAGE = 200;
export const mayChat = (u) => u.is_founder || R.isCore(u);
const ROOM = "x.on_kind = 'space' AND NOT x.gone AND x.on_id = (SELECT id FROM v3_spaces WHERE kind = 'core' LIMIT 1)";
// A doc is attached as its address. In a notification that reads as words.
export const plainRefs = (t) => t.replace(/(https?:\/\/[^\s/]+)?\/files\/[0-9a-f-]{36}/g, '[doc]').replace(/https?:\/\/\S+/g, '[link]');
const time = (x) => (typeof x === 'string' && x.length < 40 && !Number.isNaN(Date.parse(x)) ? x : null);
// since: the newest message someone has. from: the oldest. n says how many there should be between them now, so a deleted one is noticed.
// Looking back a few seconds catches two people writing at the same moment.
export async function messages({ since, from, before }) {
  const s = time(since), f = time(from), b = time(before);
  const [d] = await q(`SELECT (SELECT coalesce(json_agg(z ORDER BY z.at, z.id), '[]') FROM (SELECT id, on_id, who, text, at FROM v3_comments x WHERE ${ROOM} AND ($1::timestamptz IS NULL OR at > $1::timestamptz - interval '5 seconds') AND ($2::timestamptz IS NULL OR at < $2) ORDER BY at DESC, id LIMIT ${PAGE + 1}) z) rows,
    (SELECT count(*)::int FROM v3_comments x WHERE ${ROOM} AND at >= $3::timestamptz) n`, [s, b, f]);
  const more = d.rows.length > PAGE; return { rows: more ? d.rows.slice(1) : d.rows, more, n: d.n };
}
// Each person has one mark: where the messages they haven't read begin. A busy chat never fills up the bell or the database.
export async function mark(u, id, link) {
  const all = await q(PERSON.replace('p.*', 'p.id, p.is_founder, p.pos, p.space_id, p.core') + ' WHERE NOT p.gone AND p.pass_hash IS NOT NULL AND p.id <> $1', [u.id]), ids = all.filter(mayChat).map((p) => p.id);
  if (ids.length) await q(`INSERT INTO v3_alerts (id, person_id, kind, by, title, link, at) SELECT gen_random_uuid(), p, 'chat', $2, 'New in the core team chat', $3, c.at FROM unnest($1::uuid[]) p, v3_comments c WHERE c.id = $4
    AND NOT EXISTS (SELECT 1 FROM v3_alerts a WHERE a.person_id = p AND a.kind = 'chat' AND a.read_at IS NULL)`, [ids, u.id, link, id]);
}
// How many someone hasn't read, and the last one. $1 is that person.
export const MISSED = `(SELECT CASE WHEN count(*) > 0 THEN json_build_object('n', count(*), 'at', min(at), 'last', max(at), 'who', (array_agg(who ORDER BY at DESC))[1], 'text', left((array_agg(text ORDER BY at DESC))[1], 140)) END FROM v3_comments x WHERE ${ROOM} AND who <> $1 AND at >= (SELECT min(a.at) FROM v3_alerts a WHERE a.person_id = $1 AND a.kind = 'chat' AND a.read_at IS NULL))`;
