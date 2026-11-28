-- 2026-11-28: a clipper who lost game access appeals in the dashboard; the owner
-- approves (access back, 3 days restart) or rejects. William: "add a appeal section
-- in dashboard only i can see and i can approve appeal and they get back access".
create table if not exists public.clipper_appeals (
  id bigint generated always as identity primary key,
  username text not null references public.clipper_accounts (username) on delete cascade,
  message text not null check (char_length(message) between 3 and 1000),
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_at timestamptz
);
create index if not exists clipper_appeals_status on public.clipper_appeals (status, created_at desc);
alter table public.clipper_appeals enable row level security;
