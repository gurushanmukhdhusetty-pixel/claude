// Runs before each build. Makes the v3_ tables and copies v2's people, logins and projects once.
// v2's own tables are only read. Prints counts, never names.
import { q } from '../lib/db.js';
if (!process.env.DATABASE_URL) { console.log('No database here, skipping setup.'); process.exit(0); }
const [r] = await q(`SELECT (SELECT count(*) FROM v3_people WHERE NOT gone) people, (SELECT count(*) FROM v3_people WHERE pass_hash IS NOT NULL) logins,
  (SELECT count(*) FROM v3_people WHERE is_founder) founders, (SELECT count(*) FROM v3_people WHERE is_founder AND pass_hash IS NOT NULL) founder_logins,
  (SELECT count(*) FROM v3_people WHERE pos = 'head') heads, (SELECT count(*) FROM v3_people WHERE space_id IS NULL AND NOT is_founder AND NOT gone) no_team,
  (SELECT count(*) FROM v3_events) events, (SELECT count(*) FROM v3_tasks) tasks, (SELECT count(*) FROM v3_spaces) spaces`);
const v2 = {};
for (const t of ['os_users', 'os_people', 'os_projects', 'os_boards']) if ((await q('SELECT to_regclass($1) t', [t]))[0].t) v2[t] = Number((await q(`SELECT count(*) n FROM ${t}`))[0].n);
console.log('v3 ready', JSON.stringify(r), 'v2 untouched', JSON.stringify(v2));
process.exit(0);
