-- Plano Empresarial, fase 1: equipe (várias profissionais na mesma conta)
--
-- Só a dona usa o app. Ela cadastra as profissionais da equipe e escolhe de quem é
-- cada atendimento. Sem profissional (professional_id vazio) = a própria dona (titular),
-- então tudo o que já existe continua igual.
--
-- 1. Tabela professionals (nome, cor, serviços que faz, ativa ou não).
--    Cadastrar ou reativar uma profissional exige o plano Empresarial.
-- 2. appointments.professional_id: de quem é o atendimento (vazio = titular).
-- 3. A regra de horário encavalado passa a valer por profissional: duas pessoas
--    diferentes podem atender no mesmo horário.
-- 4. create_appointment / create_appointment_series recebem p_professional_id;
--    continue_series, extend_into_series e create_offline_appointment levam a
--    profissional da sessão de origem.

-- ---------------------------------------------------------------------
-- 1. Profissionais
-- ---------------------------------------------------------------------
create table if not exists professionals (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references profiles (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  color       text not null default '#8B7AA8' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  -- Serviços que ela faz; vazio (null) = todos
  service_ids uuid[],
  is_active   boolean not null default true,
  position    int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists professionals_owner_idx on professionals (owner_id, position);

drop trigger if exists professionals_updated_at on professionals;
create trigger professionals_updated_at before update on professionals
  for each row execute function set_updated_at();

alter table professionals enable row level security;
drop policy if exists "dados próprios" on professionals;
create policy "dados próprios" on professionals as permissive for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

do $$ begin
  alter table professionals add constraint professionals_id_owner_key unique (id, owner_id);
exception when duplicate_table or duplicate_object then null; end $$;

-- Cadastrar (ou reativar) profissional: só no plano Empresarial
create or replace function enforce_team_plan()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_active and (tg_op = 'INSERT' or not old.is_active)
     and plan_rank(effective_plan(new.owner_id)) < 3 then
    raise exception 'PLAN_LIMIT:multiProfessional';
  end if;
  return new;
end;
$$;

drop trigger if exists team_plan on professionals;
create trigger team_plan before insert or update of is_active on professionals
  for each row execute function enforce_team_plan();
revoke execute on function enforce_team_plan() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. De quem é o atendimento
-- ---------------------------------------------------------------------
alter table appointments add column if not exists professional_id uuid;

-- A profissional precisa ser da mesma conta. Sem "on delete": profissional com
-- atendimentos não pode ser apagada (o app só desativa).
do $$ begin
  alter table appointments add constraint appointments_professional_same_owner
    foreign key (professional_id, owner_id) references professionals (id, owner_id);
exception when duplicate_object then null; end $$;

create index if not exists appointments_professional_idx on appointments (professional_id)
  where professional_id is not null;

-- ---------------------------------------------------------------------
-- 3. Horário encavalado: a regra vale por profissional
--    (a regra nova é mais folgada que a antiga, então sempre entra)
-- ---------------------------------------------------------------------
do $$
declare
  old_name text;
begin
  begin
    alter table appointments add constraint appointments_no_overlap_professional
      exclude using gist (
        owner_id with =,
        (coalesce(professional_id, '00000000-0000-0000-0000-000000000000'::uuid)) with =,
        tstzrange(starts_at, busy_until) with &&
      ) where (status <> 'cancelado');
  exception
    when duplicate_table or duplicate_object then null; -- já existe (arquivo executado antes)
  end;

  for old_name in
    select conname from pg_constraint
     where conrelid = 'appointments'::regclass and contype = 'x'
       and conname <> 'appointments_no_overlap_professional'
  loop
    execute format('alter table appointments drop constraint %I', old_name);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 4. Criar agendamento com a profissional
-- ---------------------------------------------------------------------
drop function if exists create_appointment(uuid, timestamptz, uuid[], text, appointment_status, uuid, text, uuid, text, text, numeric, numeric);

create or replace function create_appointment(
  p_client_id           uuid,
  p_starts_at           timestamptz,
  p_service_ids         uuid[],
  p_notes               text default null,
  p_status              appointment_status default 'pendente',
  p_recurrence_group_id uuid default null,
  p_recurrence_rule     text default null,
  p_client_package_id   uuid default null,
  p_location_type       text default 'fixed',
  p_service_address     text default null,
  p_travel_fee          numeric default 0,
  p_price_adjustment    numeric default 0,
  p_professional_id     uuid default null
)
returns appointments
language plpgsql security invoker as $$
declare
  total_min   int;
  total_price numeric(10,2);
  v_home      boolean := p_location_type = 'home_service';
  v_fee       numeric(10,2) := case when p_location_type = 'home_service' then greatest(coalesce(p_travel_fee, 0), 0) else 0 end;
  v_adj       numeric(10,2) := coalesce(p_price_adjustment, 0);
  v_today     date;
  pkg         client_packages;
  appt        appointments;
begin
  if coalesce(array_length(p_service_ids, 1), 0) = 0 then
    raise exception 'Escolha pelo menos um serviço';
  end if;

  if p_professional_id is not null and not exists (
       select 1 from professionals where id = p_professional_id and owner_id = auth.uid() and is_active
     ) then
    raise exception 'Profissional não encontrada ou desativada';
  end if;

  select sum(s.duration_min), sum(s.price)
    into total_min, total_price
    from services s
   where s.id = any(p_service_ids) and s.owner_id = auth.uid();

  if total_min is null then
    raise exception 'Serviços não encontrados';
  end if;
  if total_price + v_fee + v_adj < 0 then
    raise exception 'O valor do atendimento não pode ser negativo';
  end if;

  -- Crédito de pacote: precisa ser da mesma cliente, ter todos os serviços dele e ter saldo
  if p_client_package_id is not null then
    select * into pkg from client_packages
     where id = p_client_package_id and owner_id = auth.uid()
     for update;
    if pkg.id is null or pkg.client_id <> p_client_id then
      raise exception 'Pacote não encontrado para esta cliente';
    end if;
    if not (pkg.service_ids <@ p_service_ids) then
      raise exception 'O atendimento precisa ter todos os serviços do pacote';
    end if;
    -- "Hoje" no fuso do estúdio (o banco roda em UTC)
    select (now() at time zone coalesce(nullif(timezone, ''), 'America/Sao_Paulo'))::date
      into v_today from profiles where id = auth.uid();
    if pkg.status <> 'active' or (pkg.expires_at is not null and pkg.expires_at < coalesce(v_today, current_date)) then
      raise exception 'Pacote vencido ou encerrado';
    end if;
    if pkg.total_sessions - pkg.used_sessions - (
         select count(*) from appointments a
          where a.client_package_id = pkg.id and a.status not in ('concluido', 'cancelado')
       ) < 1 then
      raise exception 'O pacote não tem mais sessões disponíveis';
    end if;
  end if;

  insert into appointments (client_id, starts_at, ends_at, status, total_price, price_adjustment, notes,
                            recurrence_group_id, recurrence_rule, client_package_id,
                            location_type, service_address, travel_fee, professional_id)
  values (p_client_id, p_starts_at, p_starts_at + make_interval(mins => total_min), p_status,
          total_price + v_fee + v_adj, v_adj, p_notes, p_recurrence_group_id, p_recurrence_rule, p_client_package_id,
          case when v_home then 'home_service' else 'fixed' end,
          case when v_home then p_service_address end,
          v_fee, p_professional_id)
  returning * into appt;

  insert into appointment_services (appointment_id, service_id, name, price, duration_min, position)
  select appt.id, s.id, s.name, s.price, s.duration_min, array_position(p_service_ids, s.id)
    from services s
   where s.id = any(p_service_ids) and s.owner_id = auth.uid();

  return appt;
end;
$$;

revoke execute on function create_appointment(uuid, timestamptz, uuid[], text, appointment_status, uuid, text, uuid, text, text, numeric, numeric, uuid) from anon, public;
grant execute on function create_appointment(uuid, timestamptz, uuid[], text, appointment_status, uuid, text, uuid, text, text, numeric, numeric, uuid) to authenticated;

drop function if exists create_appointment_series(uuid, timestamptz[], uuid[], text, text, uuid, text, text, numeric, numeric);

create or replace function create_appointment_series(
  p_client_id         uuid,
  p_starts_at         timestamptz[],
  p_service_ids       uuid[],
  p_notes             text default null,
  p_recurrence_rule   text default null,
  p_client_package_id uuid default null,
  p_location_type     text default 'fixed',
  p_service_address   text default null,
  p_travel_fee        numeric default 0,
  p_price_adjustment  numeric default 0,
  p_professional_id   uuid default null
)
returns setof appointments
language plpgsql security invoker as $$
declare
  grp   uuid := case when array_length(p_starts_at, 1) > 1 then gen_random_uuid() end;
  start timestamptz;
  appt  appointments;
  ids   uuid[] := '{}';
begin
  if coalesce(array_length(p_starts_at, 1), 0) = 0 then
    raise exception 'Nenhuma data para agendar';
  end if;
  foreach start in array p_starts_at loop
    appt := create_appointment(p_client_id, start, p_service_ids, p_notes, 'pendente', grp,
                               case when grp is not null then p_recurrence_rule end,
                               p_client_package_id, p_location_type, p_service_address, p_travel_fee,
                               p_price_adjustment, p_professional_id);
    ids := ids || appt.id;
  end loop;
  return query select * from appointments where id = any(ids) order by starts_at;
end;
$$;

revoke execute on function create_appointment_series(uuid, timestamptz[], uuid[], text, text, uuid, text, text, numeric, numeric, uuid) from anon, public;
grant execute on function create_appointment_series(uuid, timestamptz[], uuid[], text, text, uuid, text, text, numeric, numeric, uuid) to authenticated;

-- Série sem fim: as próximas sessões ficam com a mesma profissional da última
create or replace function continue_series(p_group uuid, p_starts_at timestamptz[])
returns setof appointments
language plpgsql security invoker as $$
declare
  last  appointments;
  v_ids uuid[];
  start timestamptz;
  appt  appointments;
  ids   uuid[] := '{}';
begin
  -- Modelo: a última sessão da série (a mais tarde)
  select * into last from appointments
   where recurrence_group_id = p_group and owner_id = auth.uid()
   order by starts_at desc
   limit 1;
  if last.id is null then
    raise exception 'Série não encontrada';
  end if;
  if last.status = 'cancelado' then
    raise exception 'Série encerrada';
  end if;
  if last.recurrence_rule is null or last.recurrence_rule ~ '(^|;)(COUNT|UNTIL)=' then
    raise exception 'Esta série tem data para acabar';
  end if;

  select array_agg(service_id order by position) into v_ids
    from appointment_services where appointment_id = last.id;

  foreach start in array p_starts_at loop
    -- Só datas depois da última sessão e no máximo ~1 ano e meio à frente
    continue when start <= last.starts_at or start > now() + interval '550 days';
    begin
      appt := create_appointment(last.client_id, start, v_ids, last.notes, 'pendente', p_group,
                                 last.recurrence_rule, null, last.location_type,
                                 last.service_address, last.travel_fee,
                                 p_professional_id => last.professional_id);
      ids := ids || appt.id;
    exception
      -- Horário já ocupado, limite do plano, serviço ou profissional desativados: pula esta data
      when exclusion_violation or raise_exception or check_violation then
        null;
    end;
  end loop;

  return query select * from appointments where id = any(ids) order by starts_at;
end;
$$;

grant execute on function continue_series(uuid, timestamptz[]) to authenticated;
revoke execute on function continue_series(uuid, timestamptz[]) from anon, public;

-- Repetir um agendamento avulso: as sessões novas ficam com a mesma profissional
create or replace function extend_into_series(
  p_appointment_id  uuid,
  p_starts_at       timestamptz[],
  p_recurrence_rule text
)
returns setof appointments
language plpgsql security invoker as $$
declare
  a     appointments;
  grp   uuid := gen_random_uuid();
  v_ids uuid[];
  start timestamptz;
  appt  appointments;
  ids   uuid[];
begin
  select * into a from appointments
   where id = p_appointment_id and owner_id = auth.uid()
   for update;
  if a.id is null then
    raise exception 'Agendamento não encontrado';
  end if;
  if a.recurrence_group_id is not null then
    raise exception 'Este agendamento já faz parte de uma série';
  end if;
  if a.status in ('concluido', 'cancelado') then
    raise exception 'Agendamento concluído ou cancelado não pode virar série';
  end if;
  if coalesce(array_length(p_starts_at, 1), 0) = 0 then
    raise exception 'Nenhuma data para agendar';
  end if;

  select array_agg(service_id order by position) into v_ids
    from appointment_services where appointment_id = a.id;

  update appointments
     set recurrence_group_id = grp, recurrence_rule = p_recurrence_rule
   where id = a.id;
  ids := array[a.id];

  foreach start in array p_starts_at loop
    appt := create_appointment(a.client_id, start, v_ids, a.notes, 'pendente', grp, p_recurrence_rule,
                               null, a.location_type, a.service_address, a.travel_fee,
                               p_professional_id => a.professional_id);
    ids := ids || appt.id;
  end loop;

  return query select * from appointments where id = any(ids) order by starts_at;
end;
$$;

grant execute on function extend_into_series(uuid, timestamptz[], text) to authenticated;
revoke execute on function extend_into_series(uuid, timestamptz[], text) from anon, public;

-- Agendamento feito sem internet também leva a profissional
create or replace function public.create_offline_appointment(p_appointment jsonb, p_services jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  r appointments;
  v_id uuid := (p_appointment->>'id')::uuid;
begin
  if jsonb_array_length(coalesce(p_services, '[]'::jsonb)) = 0 then
    raise exception 'Escolha pelo menos um serviço.' using errcode = '23514';
  end if;

  r := jsonb_populate_record(null::appointments, p_appointment);

  -- Já enviado antes (a conexão caiu no meio): não duplica
  if not exists (select 1 from appointments where id = v_id) then
    insert into appointments (
      id, client_id, starts_at, ends_at, status, total_price, price_adjustment, notes, source,
      client_package_id, location_type, service_address, travel_fee, professional_id
    ) values (
      v_id, r.client_id, r.starts_at, r.ends_at, coalesce(r.status, 'pendente'), r.total_price,
      coalesce(r.price_adjustment, 0), r.notes,
      coalesce(r.source, 'manual'), r.client_package_id,
      coalesce(r.location_type, 'fixed'), r.service_address, coalesce(r.travel_fee, 0), r.professional_id
    );
  end if;

  -- Serviços: grava se ainda não houver (cobre também agendamentos que ficaram sem eles)
  if not exists (select 1 from appointment_services where appointment_id = v_id) then
    insert into appointment_services (appointment_id, service_id, name, price, duration_min, position)
    select v_id, s.service_id, s.name, s.price, s.duration_min, coalesce(s.position, 0)
    from jsonb_populate_recordset(null::appointment_services, p_services) s;
  end if;
end;
$$;

revoke execute on function public.create_offline_appointment(jsonb, jsonb) from public, anon;
grant execute on function public.create_offline_appointment(jsonb, jsonb) to authenticated;

-- Trocar a profissional de um atendimento já marcado: só para uma ativa e no plano Empresarial
create or replace function appointments_check_professional()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.professional_id is not null
     and (tg_op = 'INSERT' or new.professional_id is distinct from old.professional_id) then
    if plan_rank(effective_plan(new.owner_id)) < 3 then
      raise exception 'PLAN_LIMIT:multiProfessional';
    end if;
    if not exists (select 1 from professionals where id = new.professional_id and is_active) then
      raise exception 'Profissional não encontrada ou desativada';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists appointments_professional on appointments;
create trigger appointments_professional before insert or update of professional_id on appointments
  for each row execute function appointments_check_professional();
revoke execute on function appointments_check_professional() from public, anon, authenticated;

notify pgrst, 'reload schema';
