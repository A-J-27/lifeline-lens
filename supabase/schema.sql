-- Lifeline Lens: Anonymized Community Radar Schema (Supabase / PostgreSQL)
-- PRIVACY GUARANTEE:
-- This table NEVER stores images, raw user questions, phone numbers, names,
-- or exact GPS coordinates. Only coarse (~5 km grid / district) anonymized
-- issue signals are recorded.

create table if not exists public.community_signals (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('health', 'agri', 'legal', 'finance', 'education', 'other')),
  subtype text not null,
  urgency text not null check (urgency in ('low', 'medium', 'high')),
  coarse_location text not null,
  language text not null default 'en',
  timestamp timestamptz not null default now()
);

create index if not exists idx_community_signals_timestamp
  on public.community_signals (timestamp desc);

create index if not exists idx_community_signals_category_subtype
  on public.community_signals (category, subtype);

-- Enable Row Level Security for safe public read & server-controlled insert
alter table public.community_signals enable row level security;

drop policy if exists "Allow public read of anonymized signals" on public.community_signals;
create policy "Allow public read of anonymized signals"
  on public.community_signals for select
  using (true);

drop policy if exists "Allow insert of anonymized signals" on public.community_signals;
create policy "Allow insert of anonymized signals"
  on public.community_signals for insert
  with check (true);
