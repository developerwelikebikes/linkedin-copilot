-- LinkedIn Copilot event mode. Run once in the Supabase SQL editor.
-- Only the server (service key in .env) reads and writes. RLS is on with no policies,
-- so the public anon key can read nothing.
create table if not exists events (
  code text primary key,
  name text not null,
  host text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create table if not exists participants (
  id uuid primary key,
  event_code text not null references events(code) on delete cascade,
  card jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists participants_event on participants(event_code);
alter table events enable row level security;
alter table participants enable row level security;

-- Delete expired events (and their guests) - run daily, e.g. with pg_cron:
-- select cron.schedule('lc-cleanup', '0 * * * *', $$delete from events where expires_at < now()$$);
