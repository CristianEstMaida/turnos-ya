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

-- ==========================================
-- ROW LEVEL SECURITY (POLICIES)
-- ==========================================

-- Aseguramos RLS activo en las 4 tablas
alter table public.businesses enable row level security;
alter table public.services enable row level security;
alter table public.availability_rules enable row level security;
alter table public.appointments enable row level security;

-- 1. BUSINESSES
-- Lectura pública (para cargar /negocio por slug)
create policy "businesses_public_read"
  on public.businesses for select
  to anon, authenticated
  using (true);

-- El dueño puede crear, editar y borrar su propio negocio
create policy "businesses_owner_insert"
  on public.businesses for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "businesses_owner_update"
  on public.businesses for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "businesses_owner_delete"
  on public.businesses for delete
  to authenticated
  using (owner_id = auth.uid());

-- 2. SERVICES
-- Lectura pública solo de servicios activos
create policy "services_public_read_active"
  on public.services for select
  to anon, authenticated
  using (is_active = true);

-- El dueño puede ver (incluidos inactivos) y gestionar sus servicios
create policy "services_owner_all"
  on public.services for all
  to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = services.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = services.business_id and b.owner_id = auth.uid()
    )
  );

-- 3. AVAILABILITY_RULES
-- Lectura pública de horarios de atención
create policy "availability_public_read"
  on public.availability_rules for select
  to anon, authenticated
  using (true);

-- El dueño gestiona sus horarios
create policy "availability_owner_all"
  on public.availability_rules for all
  to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = availability_rules.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = availability_rules.business_id and b.owner_id = auth.uid()
    )
  );

-- 4. APPOINTMENTS
-- El público puede crear turnos nuevos (sin poder leer los de otros)
create policy "appointments_public_insert"
  on public.appointments for insert
  to anon, authenticated
  with check (status in ('pending', 'confirmed'));

-- Solo el dueño puede leer, editar (confirmar/cancelar/atendido) y borrar turnos de su negocio
create policy "appointments_owner_all"
  on public.appointments for all
  to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = appointments.business_id and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = appointments.business_id and b.owner_id = auth.uid()
    )
  );

-- ==========================================
-- FUNCIÓN RPC PÚBLICA: HORARIOS OCUPADOS
-- Devuelve solo rangos ocupados, sin exponer nombres ni teléfonos
-- ==========================================
create or replace function public.get_occupied_slots(
  p_business_id uuid,
  p_date date
)
returns table (
  start_time time,
  end_time time,
  status text
)
language sql
security definer
set search_path = public
as $$
  select a.start_time, a.end_time, a.status
  from public.appointments a
  where a.business_id = p_business_id
    and a.date = p_date
    and a.status in ('pending', 'confirmed', 'completed', 'blocked')
  order by a.start_time;
$$;

grant execute on function public.get_occupied_slots(uuid, date) to anon, authenticated;
