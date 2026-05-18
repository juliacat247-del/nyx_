create extension if not exists pgcrypto;
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);
alter table posts enable row level security;
create policy "public read" on posts for select using (true);
create policy "own insert" on posts for insert with check (auth.uid() = user_id);
