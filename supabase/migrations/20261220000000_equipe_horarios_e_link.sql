-- Plano Empresarial, fase 2: horário de cada profissional e escolha da profissional no link
--
-- 1. professionals.hours: expediente próprio (7 dias, mesmo formato de business_hours).
--    Vazio (null) = segue o horário do estúdio.
-- 2. profiles.owner_bookable: a dona (titular) recebe agendamentos pelo link? (padrão: sim)
-- 3. schedule_blocks: para quem vale a folga/bloqueio.
--      professional_id vazio e owner_only = false -> todo o estúdio (como sempre foi)
--      owner_only = true                           -> só a titular
--      professional_id preenchido                  -> só aquela profissional
-- 4. public_studio devolve a equipe (nome, cor, serviços, horário) quando o estúdio
--    tem o Empresarial e profissionais ativas. Nenhum dado além disso é exposto.
-- 5. get_public_team_busy: horários ocupados de cada pessoa (sem dados das clientes).
--    get_public_busy_slots (links abertos antes desta versão) passa a mostrar só a agenda da titular.
-- 6. create_public_booking recebe p_professional: 'any' (sem preferência), 'owner' ou o id
--    da profissional. Sem preferência, o banco escolhe a primeira pessoa livre.

-- ---------------------------------------------------------------------
-- 1 a 3. Colunas novas
-- ---------------------------------------------------------------------
alter table professionals add column if not exists hours jsonb;
do $$ begin
  alter table professionals add constraint professionals_hours_is_array
    check (hours is null or jsonb_typeof(hours) = 'array');
exception when duplicate_object then null; end $$;

alter table profiles add column if not exists owner_bookable boolean not null default true;

alter table schedule_blocks
  add column if not exists professional_id uuid,
  add column if not exists owner_only boolean not null default false;

do $$ begin
  alter table schedule_blocks add constraint schedule_blocks_professional_same_owner
    foreign key (professional_id, owner_id) references professionals (id, owner_id) on delete cascade;
exception when duplicate_object then null; end $$;

do $$ begin
  alter table schedule_blocks add constraint schedule_blocks_one_target
    check (not (owner_only and professional_id is not null));
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Regras de disponibilidade de uma pessoa (titular = p_pro vazio)
-- Devolve o motivo de o horário não servir, ou null se estiver livre.
-- ---------------------------------------------------------------------
create or replace function person_slot_problem(
  p_owner    uuid,
  p_pro      uuid,
  p_tz       text,
  p_start    timestamptz,
  p_end      timestamptz,
  p_busy_end timestamptz
)
returns text
language plpgsql stable security definer set search_path = public as $$
declare
  local_ts  timestamp := p_start at time zone p_tz;
  local_end timestamp := p_end at time zone p_tz;
  v_hours   jsonb;
  d         jsonb;
  v_open    boolean;
  v_from    time;
  v_to      time;
  v_bs      time;
  v_be      time;
begin
  -- Expediente: o da profissional, se ela tiver um próprio; senão o do estúdio
  if p_pro is not null then
    select hours into v_hours from professionals where id = p_pro and owner_id = p_owner;
  end if;
  if v_hours is not null and jsonb_array_length(v_hours) > 0 then
    select e into d from jsonb_array_elements(v_hours) e
     where (e->>'day_of_week')::int = extract(dow from local_ts)::int
     limit 1;
    v_open := coalesce((d->>'is_open')::boolean, false);
    v_from := (d->>'open_time')::time;
    v_to   := (d->>'close_time')::time;
    v_bs   := nullif(d->>'break_start', '')::time;
    v_be   := nullif(d->>'break_end', '')::time;
  else
    select is_open, open_time, close_time, break_start, break_end
      into v_open, v_from, v_to, v_bs, v_be
      from business_hours
     where owner_id = p_owner and day_of_week = extract(dow from local_ts);
  end if;

  if not coalesce(v_open, false)
     or local_end::date <> local_ts::date
     or local_ts::time < v_from or local_end::time > v_to
     or (v_bs is not null and v_be is not null and local_ts::time < v_be and local_end::time > v_bs) then
    return 'Horário fora do expediente';
  end if;

  -- Folgas e bloqueios que valem para esta pessoa
  if exists (select 1 from schedule_blocks b
              where b.owner_id = p_owner and b.starts_at < p_end and b.ends_at > p_start
                and ((b.professional_id is null and not b.owner_only)
                     or (p_pro is null and b.owner_only)
                     or b.professional_id = p_pro)) then
    return 'Esse horário acabou de ser ocupado. Escolha outro.';
  end if;

  -- Atendimentos dela (com o deslocamento gravado de cada um)
  if exists (select 1 from appointments a
              where a.owner_id = p_owner and a.status <> 'cancelado'
                and a.professional_id is not distinct from p_pro
                and a.starts_at < p_busy_end and a.busy_until > p_start) then
    return 'Esse horário acabou de ser ocupado. Escolha outro.';
  end if;

  return null;
end;
$$;
revoke execute on function person_slot_problem(uuid, uuid, text, timestamptz, timestamptz, timestamptz) from public, anon, authenticated;

-- O estúdio está atendendo em equipe? (Empresarial em vigor e alguém ativo na equipe)
create or replace function team_active(p_owner uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select plan_rank(effective_plan(p_owner)) >= 3
     and exists (select 1 from professionals where owner_id = p_owner and is_active)
$$;
revoke execute on function team_active(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Página pública: a equipe
-- ---------------------------------------------------------------------
create or replace function public_studio(p_slug text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'business_name', p.business_name,
    'logo_url', p.logo_url,
    'phone', p.phone,
    'instagram', p.instagram,
    'address_street', p.address_street,
    'address_number', p.address_number,
    'address_district', p.address_district,
    'address_city', p.address_city,
    'address_state', p.address_state,
    'address_zip', p.address_zip,
    'slot_minutes', p.slot_minutes,
    'timezone', p.timezone,
    'booking_enabled', plan_rank(effective_plan(p.id)) >= 2,
    -- A cor no link é recurso do Intermediário; abaixo dele, a cor padrão
    'theme_color', case when plan_rank(effective_plan(p.id)) >= 2 then p.theme_color else '#C08497' end,
    -- Atendimento a domicílio a partir do Básico; abaixo dele, só no estúdio
    'service_mode', case when plan_rank(effective_plan(p.id)) >= 1 then p.service_mode else 'fixed' end,
    'travel_buffer_minutes', p.travel_buffer_minutes,
    'areas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'name', a.neighborhood_name,
               'travel_fee', a.travel_fee, 'allowed_days', a.allowed_days) order by a.neighborhood_name)
        from service_areas a
       where a.owner_id = p.id and a.is_active and plan_rank(effective_plan(p.id)) >= 1
    ), '[]'::jsonb),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'name', s.name, 'category', s.category,
               'price', s.price, 'duration_min', s.duration_min) order by s.category, s.name)
        from services s where s.owner_id = p.id and s.active
    ), '[]'::jsonb),
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object(
               'day_of_week', h.day_of_week, 'is_open', h.is_open,
               'open_time', to_char(h.open_time, 'HH24:MI'), 'close_time', to_char(h.close_time, 'HH24:MI'),
               'break_start', to_char(h.break_start, 'HH24:MI'), 'break_end', to_char(h.break_end, 'HH24:MI')))
        from business_hours h where h.owner_id = p.id
    ), '[]'::jsonb),
    -- Equipe (Empresarial): quem a cliente pode escolher. 'owner' = a titular (primeiro nome).
    'team', case when team_active(p.id) then (
      select coalesce(jsonb_agg(t.item order by t.ord, t.pos, t.name), '[]'::jsonb)
        from (
          select 0 as ord, 0 as pos, '' as name,
                 jsonb_build_object('key', 'owner',
                                    'name', coalesce(nullif(split_part(btrim(p.owner_name), ' ', 1), ''), p.business_name),
                                    'color', p.theme_color, 'service_ids', null, 'hours', null) as item
           where p.owner_bookable
          union all
          select 1, pr.position, pr.name,
                 jsonb_build_object('key', pr.id, 'name', pr.name, 'color', pr.color,
                                    'service_ids', pr.service_ids, 'hours', pr.hours)
            from professionals pr
           where pr.owner_id = p.id and pr.is_active
        ) t
    ) end
  )
  from profiles p
  where p.slug = lower(p_slug)
$$;
grant execute on function public_studio(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Horários ocupados por pessoa
--    who = 'owner' (titular), o id da profissional, ou 'all' (folga do estúdio todo)
-- ---------------------------------------------------------------------
create or replace function get_public_team_busy(p_slug text, p_start_date date, p_end_date date)
returns table (who text, start_time timestamptz, end_time timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare
  prof    profiles;
  v_today date;
  v_from  date;
  v_to    date;
  t_from  timestamptz;
  t_to    timestamptz;
begin
  select * into prof from profiles where slug = lower(p_slug);
  if prof.id is null or plan_rank(effective_plan(prof.id)) < 2 then
    return;
  end if;
  if p_end_date < p_start_date then
    raise exception 'Período inválido';
  end if;
  v_today := (now() at time zone prof.timezone)::date;
  v_from  := greatest(p_start_date, v_today - 2);
  v_to    := least(p_end_date, v_today + 95);
  if v_to < v_from then
    return;
  end if;
  t_from := v_from::timestamp at time zone prof.timezone;
  t_to   := (v_to + 1)::timestamp at time zone prof.timezone;

  return query
    select coalesce(a.professional_id::text, 'owner'), a.starts_at, a.busy_until
      from appointments a
     where a.owner_id = prof.id and a.status <> 'cancelado'
       and a.starts_at < t_to and a.busy_until > t_from
    union all
    select case when b.professional_id is not null then b.professional_id::text
                when b.owner_only then 'owner'
                else 'all' end,
           b.starts_at, b.ends_at
      from schedule_blocks b
     where b.owner_id = prof.id
       and b.starts_at < t_to and b.ends_at > t_from;
end;
$$;
grant execute on function get_public_team_busy(text, date, date) to anon, authenticated;

-- Links abertos antes desta versão: só a agenda da titular (é com ela que eles marcam)
create or replace function get_public_busy_slots(p_slug text, p_start_date date, p_end_date date)
returns table (start_time timestamptz, end_time timestamptz)
language sql stable security definer set search_path = public as $$
  select t.start_time, t.end_time
    from get_public_team_busy(p_slug, p_start_date, p_end_date) t
   where t.who in ('owner', 'all')
$$;
grant execute on function get_public_busy_slots(text, date, date) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Agendar pelo link com a profissional escolhida
-- ---------------------------------------------------------------------
drop function if exists create_public_booking(text, uuid[], timestamptz, text, text, text, text, uuid, text);

create or replace function create_public_booking(
  p_slug          text,
  p_service_ids   uuid[],
  p_starts_at     timestamptz,
  p_name          text,
  p_whatsapp      text,
  p_notes         text default null,
  p_location_type text default 'fixed',
  p_area_id       uuid default null,
  p_address       text default null,
  -- 'any' = sem preferência; 'owner' = a titular; senão o id da profissional
  p_professional  text default null
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  prof       profiles;
  digits     text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_min      int;
  v_price    numeric(10,2);
  v_count    int;
  v_end      timestamptz;
  v_busy_end timestamptz;     -- fim + deslocamento (domicílio)
  v_home     boolean := coalesce(p_location_type, 'fixed') = 'home_service';
  v_area     service_areas;
  v_address  text;
  local_ts   timestamp;
  v_team     boolean;
  v_choice   text := coalesce(nullif(btrim(p_professional), ''), 'any');
  v_pro      uuid;            -- profissional escolhida (vazio = titular)
  v_found    boolean := false;
  v_problem  text;
  v_pro_name text;
  cand       record;
  cli_id     uuid;
  appt       appointments;
begin
  select * into prof from profiles where slug = lower(p_slug);
  if prof.id is null then
    raise exception 'Estúdio não encontrado';
  end if;

  -- Uma reserva por vez neste estúdio: evita duas clientes no mesmo horário
  perform pg_advisory_xact_lock(hashtextextended(prof.id::text, 0));

  if length(trim(coalesce(p_name, ''))) < 3 or length(trim(p_name)) > 120 then
    raise exception 'Informe seu nome completo';
  end if;
  if length(digits) not between 10 and 13 then
    raise exception 'Informe um WhatsApp válido com DDD';
  end if;
  digits := right(digits, 11);

  if coalesce(array_length(p_service_ids, 1), 0) = 0 or array_length(p_service_ids, 1) > 6 then
    raise exception 'Escolha de 1 a 6 serviços';
  end if;
  select count(*), sum(duration_min), sum(price) into v_count, v_min, v_price
    from services where id = any(p_service_ids) and owner_id = prof.id and active;
  if v_count <> array_length(p_service_ids, 1) then
    raise exception 'Serviço indisponível';
  end if;
  v_end := p_starts_at + make_interval(mins => v_min);

  if p_starts_at < now() + interval '30 minutes' or p_starts_at > now() + interval '90 days' then
    raise exception 'Escolha um horário a partir de 30 minutos e em até 90 dias';
  end if;

  local_ts := p_starts_at at time zone prof.timezone;

  -- Local do atendimento conforme o modelo do estúdio
  if prof.service_mode = 'fixed' and v_home then
    raise exception 'Este estúdio não faz atendimento a domicílio';
  end if;
  if prof.service_mode = 'home_service' and not v_home then
    raise exception 'Este estúdio atende somente a domicílio';
  end if;
  if v_home then
    select * into v_area from service_areas
     where id = p_area_id and owner_id = prof.id and is_active;
    if v_area.id is null then
      raise exception 'Escolha um bairro atendido';
    end if;
    if not (extract(dow from local_ts)::int = any(v_area.allowed_days)) then
      raise exception 'O estúdio não atende esse bairro neste dia da semana';
    end if;
    v_address := nullif(trim(left(coalesce(p_address, ''), 300)), '');
    if v_address is null or length(v_address) < 5 then
      raise exception 'Informe o endereço completo do atendimento';
    end if;
  end if;
  v_busy_end := v_end + case when v_home then make_interval(mins => prof.travel_buffer_minutes) else interval '0' end;

  -- Quem atende. Sem equipe: sempre a titular (como antes).
  v_team := team_active(prof.id);
  if not v_team then
    v_problem := person_slot_problem(prof.id, null, prof.timezone, p_starts_at, v_end, v_busy_end);
    if v_problem is not null then
      raise exception '%', v_problem;
    end if;
    v_pro := null;
  else
    -- Candidatas em ordem: a titular (se recebe pelo link) e as profissionais ativas que fazem
    -- todos os serviços escolhidos. Escolha específica: só ela.
    for cand in
      select c.pro, c.name from (
        select null::uuid as pro, 0 as ord, 0 as pos, ''::text as name
         where prof.owner_bookable and v_choice in ('any', 'owner')
        union all
        select pr.id, 1, pr.position, pr.name
          from professionals pr
         where pr.owner_id = prof.id and pr.is_active
           and (pr.service_ids is null or cardinality(pr.service_ids) = 0 or p_service_ids <@ pr.service_ids)
           and (v_choice = 'any' or pr.id::text = v_choice)
      ) c
      order by c.ord, c.pos, c.name
    loop
      v_problem := person_slot_problem(prof.id, cand.pro, prof.timezone, p_starts_at, v_end, v_busy_end);
      if v_problem is null then
        v_pro := cand.pro;
        v_pro_name := nullif(cand.name, '');
        v_found := true;
        exit;
      end if;
    end loop;
    if not v_found then
      if v_choice <> 'any' and v_problem is null then
        raise exception 'Essa profissional não está disponível. Escolha outra.';
      end if;
      raise exception '%', coalesce(v_problem, 'Esse horário acabou de ser ocupado. Escolha outro.');
    end if;
  end if;

  -- Cliente: reaproveita o cadastro pelo WhatsApp ou cria um novo
  select id into cli_id from clients
   where owner_id = prof.id and right(regexp_replace(coalesce(whatsapp, ''), '\D', '', 'g'), 11) = digits
   order by created_at limit 1;
  if cli_id is null then
    insert into clients (owner_id, name, whatsapp, address, neighborhood)
    values (prof.id, initcap(trim(p_name)), digits,
            case when v_home then v_address end, case when v_home then v_area.neighborhood_name end)
    returning id into cli_id;
  elsif v_home then
    -- Guarda o endereço na ficha se ainda não houver
    update clients set address = coalesce(nullif(address, ''), v_address),
                       neighborhood = coalesce(nullif(neighborhood, ''), v_area.neighborhood_name)
     where id = cli_id;
  end if;

  if (select count(*) from appointments
       where owner_id = prof.id and client_id = cli_id and source = 'online'
         and status in ('pendente', 'confirmado') and starts_at > now()) >= 3 then
    raise exception 'Você já tem horários marcados. Fale com o estúdio pelo WhatsApp.';
  end if;

  insert into appointments (owner_id, client_id, starts_at, ends_at, status, total_price, notes, source,
                            location_type, service_address, travel_fee, professional_id)
  values (prof.id, cli_id, p_starts_at, v_end,
          case when prof.booking_auto_approve then 'confirmado' else 'pendente' end::appointment_status,
          v_price + case when v_home then v_area.travel_fee else 0 end,
          nullif(trim(left(coalesce(p_notes, ''), 500)), ''), 'online',
          case when v_home then 'home_service' else 'fixed' end,
          case when v_home then v_address || ' – ' || v_area.neighborhood_name end,
          case when v_home then v_area.travel_fee else 0 end,
          v_pro)
  returning * into appt;

  insert into appointment_services (appointment_id, service_id, owner_id, name, price, duration_min, position)
  select appt.id, s.id, prof.id, s.name, s.price, s.duration_min, array_position(p_service_ids, s.id)
    from services s where s.id = any(p_service_ids) and s.owner_id = prof.id;

  return jsonb_build_object(
    'id', appt.id, 'starts_at', appt.starts_at, 'ends_at', appt.ends_at,
    'status', appt.status, 'total_price', appt.total_price,
    'location_type', appt.location_type, 'service_address', appt.service_address,
    'travel_fee', appt.travel_fee,
    -- Com equipe: com quem ficou marcado (a titular aparece pelo primeiro nome)
    'professional_name', case when v_team then coalesce(
      v_pro_name, nullif(split_part(btrim(prof.owner_name), ' ', 1), ''), prof.business_name) end
  );
exception
  when exclusion_violation then
    raise exception 'Esse horário acabou de ser ocupado. Escolha outro.';
end;
$$;

grant execute on function create_public_booking(text, uuid[], timestamptz, text, text, text, text, uuid, text, text)
  to anon, authenticated;

notify pgrst, 'reload schema';
