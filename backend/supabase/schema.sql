-- BuildEstate: Supabase (Postgres) schema
-- Run this once in the Supabase SQL Editor (Project > SQL Editor > New query > Run).
-- Replaces the MongoDB/Mongoose data layer. Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE.

create extension if not exists pgcrypto; -- gen_random_uuid()

-- ── users ──────────────────────────────────────────────────────────────────
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password text not null,
  reset_token text,
  reset_token_expire timestamptz,

  is_email_verified boolean not null default false,
  email_verification_token text,
  verification_token_expiry timestamptz,

  status text not null default 'active' check (status in ('active', 'suspended', 'banned')),
  suspended_until timestamptz,
  ban_reason text,
  suspend_reason text,
  banned_at timestamptz,
  suspended_at timestamptz,
  banned_by text,
  suspended_by text,
  last_active timestamptz,

  failed_login_attempts integer not null default 0,
  lock_until timestamptz,

  user_refresh_token_hash text,
  user_refresh_token_expiry timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_users_status_created on users (status, created_at desc);
create index if not exists idx_users_suspended_until on users (suspended_until);

-- ── admins ─────────────────────────────────────────────────────────────────
create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password text not null,
  role text not null default 'admin',
  last_login timestamptz,

  failed_login_attempts integer not null default 0,
  lock_until timestamptz,

  refresh_token_hash text,
  refresh_token_expiry timestamptz
);

-- ── properties ─────────────────────────────────────────────────────────────
create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  location text not null,
  price numeric not null,
  image text[] not null default '{}',
  beds integer not null,
  baths integer not null,
  sqft numeric not null,
  type text not null,
  availability text not null,
  description text not null,
  amenities jsonb not null default '[]',
  phone text not null,
  google_map_link text not null default '',

  status text not null default 'active' check (status in ('pending', 'active', 'rejected', 'expired')),
  posted_by uuid references users(id) on delete set null,
  rejection_reason text not null default '',
  expires_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_properties_status on properties (status);
create index if not exists idx_properties_created on properties (created_at desc);
create index if not exists idx_properties_status_created on properties (status, created_at desc);
create index if not exists idx_properties_posted_by on properties (posted_by, created_at desc);
create index if not exists idx_properties_expires_at on properties (expires_at);
create index if not exists idx_properties_filters on properties (price, beds, type, location);

-- ── appointments ───────────────────────────────────────────────────────────
create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  guest_info jsonb,
  date timestamptz not null,
  time text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  meeting_link text,
  meeting_platform text default 'other' check (meeting_platform in ('zoom', 'google-meet', 'teams', 'other')),
  notes text,
  cancel_reason text,
  reminder_sent boolean not null default false,
  feedback jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_appointments_user_date on appointments (user_id, date desc);
create index if not exists idx_appointments_property_date on appointments (property_id, date desc);
create index if not exists idx_appointments_status on appointments (status);

-- ── forms (contact submissions) ───────────────────────────────────────────
create table if not exists forms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── news_subscribers (newsletter signups) ─────────────────────────────────
create table if not exists news_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null
);

-- ── ai_models ──────────────────────────────────────────────────────────────
create table if not exists ai_models (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  model_id text not null,
  badge text not null default '',
  description text not null default '',
  is_active boolean not null default true,
  is_default boolean not null default false,
  "order" integer not null default 0,
  provider text not null default 'nvidia' check (provider in ('nvidia', 'github')),
  config jsonb not null default '{"maxTokens":6000,"timeoutMs":90000,"temperature":0.3,"topP":1,"enableThinking":false,"reasoningBudget":null}',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── admin_activity_logs ────────────────────────────────────────────────────
create table if not exists admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_email text not null,
  action text not null check (action in (
    'approve_property', 'reject_property', 'delete_property',
    'bulk_approve_properties', 'bulk_reject_properties', 'bulk_delete_properties',
    'suspend_user', 'ban_user', 'unban_user', 'delete_user',
    'bulk_suspend_users', 'bulk_ban_users'
  )),
  target_type text not null check (target_type in ('property', 'user', 'appointment')),
  target_id uuid, -- polymorphic: points at properties/users/appointments depending on target_type, no FK
  target_name text not null default '',
  metadata jsonb not null default '{}',
  ip_address text not null default 'unknown',
  user_agent text not null default 'unknown',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_activity_admin_created on admin_activity_logs (admin_email, created_at desc);
create index if not exists idx_activity_action_created on admin_activity_logs (action, created_at desc);
create index if not exists idx_activity_target_created on admin_activity_logs (target_type, created_at desc);
create index if not exists idx_activity_target_id on admin_activity_logs (target_id);
create index if not exists idx_activity_created on admin_activity_logs (created_at desc);

-- ── stats (API request metrics) ───────────────────────────────────────────
create table if not exists stats (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null,
  method text not null check (method in ('GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD')),
  "timestamp" timestamptz not null default now(),
  response_time numeric not null,
  status_code integer not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_stats_endpoint_timestamp on stats (endpoint, "timestamp" desc);
create index if not exists idx_stats_method on stats (method);
create index if not exists idx_stats_status_code on stats (status_code);

-- ── search_cache / trends_cache (TTL replaced by expires_at, no pg_cron needed —
--    read path filters expires_at > now() and opportunistically deletes stale rows) ──
create table if not exists search_cache (
  id uuid primary key default gen_random_uuid(),
  cache_key text not null unique,
  data jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '3 days')
);
create index if not exists idx_search_cache_key on search_cache (cache_key);
create index if not exists idx_search_cache_expires on search_cache (expires_at);

create table if not exists trends_cache (
  id uuid primary key default gen_random_uuid(),
  cache_key text not null unique,
  data jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);
create index if not exists idx_trends_cache_key on trends_cache (cache_key);
create index if not exists idx_trends_cache_expires on trends_cache (expires_at);
