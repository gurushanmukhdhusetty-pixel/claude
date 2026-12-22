# Cinematy OS v3

The team's workspace: Today, Events, Content, People and four spaces (Founders, Core team, Own teams, Campus teams).

- `lib/rules.js` decides who sees and does what. `lib/ops.js` holds every change. `lib/state.js` builds what one person may see.
- `lib/plan.json` holds real names and plans and is **never committed**. Copy `lib/plan.example.json` to make one.
- Needs `DATABASE_URL` and `SESSION_SECRET`. `SETUP_KEY` is only for the first login on an empty database.
- `npm run build` makes the `v3_` tables and copies people, logins and projects from v2 once. v2's `os_` tables are only read.
- Text is stored as plain marked text (`lib/md.js`), so old text needs no change. `components/Editor.js` is the editor.
- Docs and sheets: `lib/files.js` (saving, versions), `lib/sheet.js` (columns, sums, download). A file loads only when it's opened, and saves at most once in 10 seconds.
- A second role lives in `v3_people.also` and counts only once a founder says yes.
- Nothing polls. A visit is one call, and each change is one call.
