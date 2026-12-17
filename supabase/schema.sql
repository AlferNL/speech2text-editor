create table public.recordings (
  id uuid primary key default gen_random_uuid(),
  transcription text,
  audio_url text,
  audio_path text,
  created_at timestamptz default now()
);
alter table public.recordings enable row level security;
revoke all on public.recordings from public, anon, authenticated;
grant select, insert on public.recordings to service_role;
create index recordings_created_at_idx on public.recordings (created_at desc);
