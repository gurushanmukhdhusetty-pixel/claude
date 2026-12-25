// Postgres access. v3 keeps everything in its own v3_ tables; v2's os_ tables are only ever read.
import pg from 'pg';
import { start, DEPTS } from './start.js';

pg.types.setTypeParser(1082, (v) => v); // dates stay as plain YYYY-MM-DD
let pool, ready;
const getPool = () => (pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 60000, keepAlive: true, connectionTimeoutMillis: 10000 }));

const SCHEMA = `
CREATE TABLE IF NOT EXISTS v3_settings (key text PRIMARY KEY, value jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS v3_spaces (
  id uuid PRIMARY KEY, kind text NOT NULL, slug text UNIQUE, name text NOT NULL, about text NOT NULL DEFAULT '',
  sort int NOT NULL DEFAULT 0, gone boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS v3_people (
  id uuid PRIMARY KEY, name text NOT NULL, title text NOT NULL DEFAULT '', space_id uuid REFERENCES v3_spaces(id),
  pos text NOT NULL DEFAULT 'member', phone text NOT NULL DEFAULT '', email text NOT NULL DEFAULT '', away boolean NOT NULL DEFAULT false,
  is_founder boolean NOT NULL DEFAULT false, username text UNIQUE, pass_hash text, must_change boolean NOT NULL DEFAULT true,
  fails int NOT NULL DEFAULT 0, fail_at timestamptz, read_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(), gone boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS v3_events (
  id uuid PRIMARY KEY, name text NOT NULL, date date, place text NOT NULL DEFAULT '', about text NOT NULL DEFAULT '',
  space_id uuid REFERENCES v3_spaces(id), lead_id uuid, steps text[] NOT NULL DEFAULT '{Plan,Promote}', shared uuid[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'on', reply text NOT NULL DEFAULT '', created_by uuid, created_at timestamptz NOT NULL DEFAULT now(), gone boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS v3_posts (
  id uuid PRIMARY KEY, title text NOT NULL, kind text NOT NULL DEFAULT 'Reel', space_id uuid REFERENCES v3_spaces(id), event_id uuid,
  stage text NOT NULL DEFAULT 'Idea', who uuid, date date, idea text NOT NULL DEFAULT '', script text NOT NULL DEFAULT '',
  shoot_date date, shoot_place text NOT NULL DEFAULT '', crew text NOT NULL DEFAULT '', editor uuid, drive text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '', approval text NOT NULL DEFAULT '', reply text NOT NULL DEFAULT '', live_url text NOT NULL DEFAULT '',
  posted_at timestamptz, backs uuid[] NOT NULL DEFAULT '{}', created_by uuid, created_at timestamptz NOT NULL DEFAULT now(), gone boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS v3_tasks (
  id uuid PRIMARY KEY, event_id uuid REFERENCES v3_events(id), space_id uuid REFERENCES v3_spaces(id), step text NOT NULL DEFAULT '',
  text text NOT NULL, about text NOT NULL DEFAULT '', subs jsonb NOT NULL DEFAULT '[]', who uuid, helpers uuid[] NOT NULL DEFAULT '{}', due date, wait text NOT NULL DEFAULT '', done_at timestamptz,
  created_by uuid, created_at timestamptz NOT NULL DEFAULT clock_timestamp(), gone boolean NOT NULL DEFAULT false,
  CHECK (num_nonnulls(event_id, space_id) = 1));
CREATE TABLE IF NOT EXISTS v3_pins (
  id uuid PRIMARY KEY, event_id uuid REFERENCES v3_events(id), space_id uuid REFERENCES v3_spaces(id), title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '', url text NOT NULL DEFAULT '', created_by uuid, created_at timestamptz NOT NULL DEFAULT clock_timestamp(), gone boolean NOT NULL DEFAULT false,
  CHECK (num_nonnulls(event_id, space_id) = 1));
CREATE TABLE IF NOT EXISTS v3_comments (
  id uuid PRIMARY KEY, on_kind text NOT NULL, on_id uuid NOT NULL, who uuid NOT NULL, text text NOT NULL, tags uuid[] NOT NULL DEFAULT '{}',
  at timestamptz NOT NULL DEFAULT clock_timestamp(), gone boolean NOT NULL DEFAULT false);
CREATE INDEX IF NOT EXISTS v3_comments_on ON v3_comments(on_id);
CREATE TABLE IF NOT EXISTS v3_files (
  id uuid PRIMARY KEY, event_id uuid REFERENCES v3_events(id), space_id uuid REFERENCES v3_spaces(id), kind text NOT NULL DEFAULT 'doc', title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '', data jsonb, rev int NOT NULL DEFAULT 1, tagged jsonb NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT clock_timestamp(), updated_by uuid,
  created_by uuid, created_at timestamptz NOT NULL DEFAULT clock_timestamp(), gone boolean NOT NULL DEFAULT false,
  CHECK (num_nonnulls(event_id, space_id) = 1));
CREATE TABLE IF NOT EXISTS v3_versions (id bigserial PRIMARY KEY, file_id uuid NOT NULL REFERENCES v3_files(id), at timestamptz NOT NULL, by uuid, body text NOT NULL DEFAULT '', data jsonb);
CREATE INDEX IF NOT EXISTS v3_versions_of ON v3_versions(file_id, id);
CREATE TABLE IF NOT EXISTS v3_meetings (
  id uuid PRIMARY KEY, title text NOT NULL, at timestamptz NOT NULL, minutes int NOT NULL DEFAULT 30, place text NOT NULL DEFAULT '', link text NOT NULL DEFAULT '',
  agenda text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '', decisions text NOT NULL DEFAULT '', came uuid[] NOT NULL DEFAULT '{}', sent_at timestamptz, people uuid[] NOT NULL DEFAULT '{}', answers jsonb NOT NULL DEFAULT '{}', why jsonb NOT NULL DEFAULT '{}', every text NOT NULL DEFAULT '', reminded timestamptz,
  event_id uuid REFERENCES v3_events(id), space_id uuid REFERENCES v3_spaces(id), created_by uuid, created_at timestamptz NOT NULL DEFAULT clock_timestamp(), gone boolean NOT NULL DEFAULT false,
  CHECK (num_nonnulls(event_id, space_id) <= 1));
CREATE TABLE IF NOT EXISTS v3_reminders (id uuid PRIMARY KEY, person_id uuid NOT NULL REFERENCES v3_people(id), task_id uuid NOT NULL REFERENCES v3_tasks(id), at timestamptz NOT NULL, sent_at timestamptz, UNIQUE (person_id, task_id));
CREATE TABLE IF NOT EXISTS v3_alerts (id uuid PRIMARY KEY, person_id uuid NOT NULL REFERENCES v3_people(id), kind text NOT NULL, by uuid, title text NOT NULL, text text NOT NULL DEFAULT '', link text NOT NULL, at timestamptz NOT NULL DEFAULT clock_timestamp(), read_at timestamptz);
CREATE INDEX IF NOT EXISTS v3_alerts_for ON v3_alerts(person_id, at);
CREATE TABLE IF NOT EXISTS v3_notices (id uuid PRIMARY KEY, title text NOT NULL, text text NOT NULL DEFAULT '', at timestamptz NOT NULL, by uuid NOT NULL REFERENCES v3_people(id), sent_at timestamptz, gone boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS v3_push (endpoint text PRIMARY KEY, person_id uuid NOT NULL REFERENCES v3_people(id), keys jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());`;

// Changes to tables that already exist. Raise VERSION when you add one.
const VERSION = 10, UPGRADE = `ALTER TABLE v3_tasks ADD COLUMN IF NOT EXISTS about text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS subs jsonb NOT NULL DEFAULT '[]', ADD COLUMN IF NOT EXISTS meeting_id uuid;
  ALTER TABLE v3_events ADD COLUMN IF NOT EXISTS size text NOT NULL DEFAULT 'minor';
  ALTER TABLE v3_people ADD COLUMN IF NOT EXISTS also jsonb NOT NULL DEFAULT '[]', ADD COLUMN IF NOT EXISTS mute text[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS core jsonb;
  ALTER TABLE v3_meetings ADD COLUMN IF NOT EXISTS guests jsonb NOT NULL DEFAULT '[]', ADD COLUMN IF NOT EXISTS open boolean NOT NULL DEFAULT false`;
// A full copy of everything, kept in the database from just before the tables last changed.
const COPY = `INSERT INTO v3_settings (key, value) SELECT 'copy-before-${VERSION}', jsonb_build_object('at', now()${['spaces', 'people', 'events', 'posts', 'tasks', 'pins', 'comments', 'files', 'versions', 'meetings', 'reminders'].map((t) => `, '${t}', (SELECT coalesce(jsonb_agg(to_jsonb(x)), '[]') FROM v3_${t} x)`).join('')}) ON CONFLICT (key) DO NOTHING`;
async function setup() {
  const c = await getPool().connect();
  try {
    const done = await c.query("SELECT to_regclass('v3_settings') t");
    if (done.rows[0].t && (await c.query("SELECT 1 FROM v3_settings WHERE key = 'version' AND value = $1", [String(VERSION)])).rows.length) return;
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(730003)');
    if (done.rows[0].t) await c.query(COPY);
    await c.query(SCHEMA);
    await c.query(UPGRADE);
    if (!(await c.query("SELECT 1 FROM v3_settings WHERE key = 'started'")).rows.length) await start((t, p) => c.query(t, p).then((r) => r.rows));
    // Teams added later. One that is already there is left alone.
    for (const [i, [slug, name]] of DEPTS.entries()) await c.query("INSERT INTO v3_spaces (id, kind, slug, name, sort) VALUES (gen_random_uuid(), 'dept', $1, $2, $3) ON CONFLICT (slug) DO NOTHING", [slug, name, i + 10]);
    await c.query("INSERT INTO v3_settings (key, value) VALUES ('version', $1) ON CONFLICT (key) DO UPDATE SET value = $1", [String(VERSION)]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}
export async function q(text, params = []) {
  ready ??= setup().catch((e) => { ready = undefined; throw e; });
  await ready;
  return (await getPool().query(text, params)).rows;
}
// A person with the kind of each team they're on, first role and second.
export const PERSON = `SELECT p.*, s.kind space_kind, s.slug space_slug, (SELECT coalesce(jsonb_agg(a || jsonb_build_object('space_kind', z.kind, 'space_slug', z.slug)), '[]') FROM jsonb_array_elements(p.also) a JOIN v3_spaces z ON z.id = (a->>'space_id')::uuid AND NOT z.gone) also
  FROM v3_people p LEFT JOIN v3_spaces s ON s.id = p.space_id`;
