-- Extensión para UUIDs
create extension if not exists "pgcrypto";

-- 1. Negocios / Comercios
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  name text not null,
  category text,
  phone_whatsapp text not null,
  address text,
  auto_confirm boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Servicios del comercio
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  price numeric(12, 2),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Horarios de atención por día de semana (0 = Domingo, 1 = Lunes, ..., 6 = Sábado)
create table if not exists public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (start_time < end_time)
);

-- 4. Turnos y bloqueos manuales
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  date date not null,
  start_time time not null,
  end_time time not null,
  client_name text not null,
  client_phone text not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'blocked')),
  notes text,
  created_at timestamptz not null default now(),
  check (start_time < end_time)
);

-- Índices para acelerar consultas de disponibilidad y agenda diaria
create index if not exists idx_services_business on public.services(business_id);
create index if not exists idx_availability_business_day on public.availability_rules(business_id, day_of_week);
create index if not exists idx_appointments_business_date on public.appointments(business_id, date);