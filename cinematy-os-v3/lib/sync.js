// How a phone and the server agree on what is new, without sending everything again.
// Long lists are split into small groups. Each group has a short tag made from what is in it. The phone sends the tags it has, and gets back only the groups whose tag is different.
const up = (a, b) => (a === b ? 0 : a == null ? 1 : b == null ? -1 : a < b ? -1 : 1), by = (...f) => (a, b) => { for (const g of f) { const r = up(g(a), g(b)); if (r) return r; } return up(a.id, b.id); };
const down = (f) => (a, b) => up(f(b), f(a)) || up(a.id, b.id), name = (a, b) => a.name.localeCompare(b.name, 'en') || up(a.id, b.id);
export const ORDER = {
  spaces: (a, b) => a.sort - b.sort || name(a, b), people: (a, b) => b.is_founder - a.is_founder || (a.is_founder && (a.title !== 'Founder') - (b.title !== 'Founder')) || name(a, b),
  events: by((x) => x.date, (x) => x.created_at), posts: by((x) => x.date, (x) => x.created_at), tasks: by((x) => x.created_at), pins: by((x) => x.created_at),
  files: down((x) => x.updated_at), comments: by((x) => x.at), meetings: by((x) => x.at), alerts: down((x) => x.at),
};
export const LISTS = ['events', 'posts', 'tasks', 'pins', 'files', 'comments', 'meetings', 'alerts'];
export const spot = (id, n) => parseInt(id.slice(-4), 16) & (n - 1);
export const V = 1;

// On the phone: puts what came back on top of what was there. Gives null when it doesn't add up, and then the phone asks for everything.
export function merge(was, d) {
  if (d.v !== V || (d.delta && !was)) return null;
  const s = { ...(d.delta ? was.s : null), ...d.k }, have = { v: V, k: { ...(d.delta ? was.have.k : null), ...d.kt }, l: { ...(d.delta ? was.have.l : null) } };
  for (const key in d.l) {
    const { n, b, t, c } = d.l[key], had = have.l[key]?.split('.'), same = had?.length === n, tags = same ? had : Array(n).fill('');
    const list = (same ? s[key].filter((x) => !(spot(x.id, n) in b)) : []).concat(...Object.values(b)).sort(ORDER[key]);
    if (list.length !== c) return null;
    for (const i in t) tags[i] = t[i];
    s[key] = list; have.l[key] = tags.join('.');
  }
  return { s, have };
}
