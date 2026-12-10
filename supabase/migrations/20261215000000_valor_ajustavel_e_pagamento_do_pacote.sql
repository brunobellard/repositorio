-- =====================================================================
-- Bellaflow — Valor ajustável do atendimento, receita na data do atendimento
--             e pagamento do pacote editável
--
-- Como aplicar: Supabase Dashboard > SQL Editor > colar e executar.
-- Pode ser executado mais de uma vez sem problema.
-- RODAR ANTES do deploy do app com "Ajustar valor", "Valor recebido" e
-- "Data do pagamento" do pacote. O app antigo continua funcionando com ele.
--
-- 1. Valor combinado: ao agendar ou editar, a profissional pode mudar o valor.
--    A diferença para o preço dos serviços fica em price_adjustment; assim, se
--    os serviços mudarem depois, o ajuste continua valendo.
-- 2. Valor recebido: ao concluir, dá para informar quanto foi recebido de fato
--    (desconto, acréscimo, gorjeta). O Financeiro usa esse valor.
-- 3. Receita na data do atendimento: atendimento de um dia que já passou entra
--    no Financeiro no dia em que foi feito (antes entrava no dia da conclusão).
-- 4. Pacote: data do pagamento na venda e, depois de vendido, corrigir valor
--    pago, forma e data (a receita no Financeiro acompanha).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Valor combinado do atendimento
-- ---------------------------------------------------------------------
alter table appointments add column if not exists price_adjustment numeric(10,2) not null default 0;

-- Assinatura nova (com p_price_adjustment): a antiga sai para não haver duas versões
drop function if exists create_appointment(uuid, timestamptz, uuid[], text, appointment_status, uuid, text, uuid, text, text, numeric);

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
  p_price_adjustment    numeric default 0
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
                            location_type, service_address, travel_fee)
  values (p_client_id, p_starts_at, p_starts_at + make_interval(mins => total_min), p_status,
          total_price + v_fee + v_adj, v_adj, p_notes, p_recurrence_group_id, p_recurrence_rule, p_client_package_id,
          case when v_home then 'home_service' else 'fixed' end,
          case when v_home then p_service_address end,
          v_fee)
  returning * into appt;

  insert into appointment_services (appointment_id, service_id, name, price, duration_min, position)
  select appt.id, s.id, s.name, s.price, s.duration_min, array_position(p_service_ids, s.id)
    from services s
   where s.id = any(p_service_ids) and s.owner_id = auth.uid();

  return appt;
end;
$$;

revoke execute on function create_appointment(uuid, timestamptz, uuid[], text, appointment_status, uuid, text, uuid, text, text, numeric, numeric) from anon, public;
grant execute on function create_appointment(uuid, timestamptz, uuid[], text, appointment_status, uuid, text, uuid, text, text, numeric, numeric) to authenticated;

-- Série: o mesmo valor combinado em todas as sessões
drop function if exists create_appointment_series(uuid, timestamptz[], uuid[], text, text, uuid, text, text, numeric);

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
  p_price_adjustment  numeric default 0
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
                               p_price_adjustment);
    ids := ids || appt.id;
  end loop;
  return query select * from appointments where id = any(ids) order by starts_at;
end;
$$;

revoke execute on function create_appointment_series(uuid, timestamptz[], uuid[], text, text, uuid, text, text, numeric, numeric) from anon, public;
grant execute on function create_appointment_series(uuid, timestamptz[], uuid[], text, text, uuid, text, text, numeric, numeric) to authenticated;

-- Editar serviços mantém o ajuste do valor
create or replace function update_appointments(
  p_ids            uuid[],
  p_shift          interval default '0',
  p_service_ids    uuid[] default null,
  p_mark_exception boolean default false,
  p_new_group      boolean default false
)
returns setof appointments
language plpgsql security invoker as $$
declare
  v_min   int;
  v_price numeric(10,2);
  grp     uuid := case when p_new_group then gen_random_uuid() end;
  a       appointments;
begin
  if p_service_ids is not null then
    if coalesce(array_length(p_service_ids, 1), 0) = 0 then
      raise exception 'Escolha pelo menos um serviço';
    end if;
    select sum(s.duration_min), sum(s.price) into v_min, v_price
      from services s where s.id = any(p_service_ids) and s.owner_id = auth.uid();
    if v_min is null then
      raise exception 'Serviços não encontrados';
    end if;
  end if;

  -- Ordem que evita esbarrar na própria série ao mover para frente/para trás
  for a in
    select * from appointments
     where id = any(p_ids) and owner_id = auth.uid() and status not in ('concluido', 'cancelado')
     order by case when p_shift > interval '0' then starts_at end desc, starts_at asc
  loop
    update appointments set
      starts_at = a.starts_at + p_shift,
      ends_at   = a.starts_at + p_shift
                  + coalesce(make_interval(mins => v_min), a.ends_at - a.starts_at),
      -- Serviços + taxa de deslocamento + ajuste combinado (nunca abaixo de zero)
      total_price = coalesce(greatest(v_price + a.travel_fee + a.price_adjustment, 0), a.total_price),
      -- Sem todos os serviços do pacote, a sessão deixa de usar o pacote (e o crédito fica livre)
      client_package_id = case
        when p_service_ids is not null and a.client_package_id is not null
             and not exists (select 1 from client_packages p
                              where p.id = a.client_package_id and p.service_ids <@ p_service_ids)
          then null
        else a.client_package_id end,
      is_recurrence_exception = a.is_recurrence_exception or p_mark_exception,
      recurrence_group_id = case when p_new_group then grp else a.recurrence_group_id end
    where id = a.id;

    if p_service_ids is not null then
      delete from appointment_services where appointment_id = a.id;
      insert into appointment_services (appointment_id, service_id, name, price, duration_min, position)
      select a.id, s.id, s.name, s.price, s.duration_min, array_position(p_service_ids, s.id)
        from services s where s.id = any(p_service_ids) and s.owner_id = auth.uid();
    end if;
  end loop;

  return query select * from appointments where id = any(p_ids) and owner_id = auth.uid() order by starts_at;
end;
$$;

grant execute on function update_appointments(uuid[], interval, uuid[], boolean, boolean) to authenticated;
revoke execute on function update_appointments(uuid[], interval, uuid[], boolean, boolean) from anon, public;

-- Mudar o valor combinado de agendamentos em aberto (um ou vários da série)
create or replace function set_appointment_price(p_ids uuid[], p_total numeric)
returns setof appointments
language plpgsql security invoker as $$
begin
  if p_total is null or p_total < 0 then
    raise exception 'O valor do atendimento não pode ser negativo';
  end if;

  update appointments a set
    total_price = p_total,
    price_adjustment = p_total - a.travel_fee
                       - coalesce((select sum(s.price) from appointment_services s where s.appointment_id = a.id), 0)
  where a.id = any(p_ids) and a.owner_id = auth.uid() and a.status not in ('concluido', 'cancelado');

  return query select * from appointments where id = any(p_ids) and owner_id = auth.uid() order by starts_at;
end;
$$;

grant execute on function set_appointment_price(uuid[], numeric) to authenticated;
revoke execute on function set_appointment_price(uuid[], numeric) from anon, public;

-- Agendamento feito sem internet também leva o ajuste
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
      client_package_id, location_type, service_address, travel_fee
    ) values (
      v_id, r.client_id, r.starts_at, r.ends_at, coalesce(r.status, 'pendente'), r.total_price,
      coalesce(r.price_adjustment, 0), r.notes,
      coalesce(r.source, 'manual'), r.client_package_id,
      coalesce(r.location_type, 'fixed'), r.service_address, coalesce(r.travel_fee, 0)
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

-- ---------------------------------------------------------------------
-- 2 e 3. Concluir com o valor recebido e a data certa
-- ---------------------------------------------------------------------
drop function if exists complete_appointment(uuid, payment_method);

create or replace function complete_appointment(
  p_appointment_id uuid,
  p_payment_method payment_method default null,
  p_amount         numeric default null
)
returns transactions
language plpgsql security invoker as $$
declare
  appt    appointments;
  tx      transactions;
  covered numeric(10,2) := 0;
  due     numeric(10,2);
  v_tz    text;
  v_when  timestamptz := now();
begin
  select * into appt from appointments
   where id = p_appointment_id and owner_id = auth.uid()
   for update;

  if appt.id is null then
    raise exception 'Agendamento não encontrado';
  end if;
  if p_amount is not null and p_amount < 0 then
    raise exception 'O valor recebido não pode ser negativo';
  end if;

  -- Valor já pago no pacote: o preço de uma sessão de cada serviço do pacote
  if appt.client_package_id is not null then
    select coalesce(sum(s.price), 0)
      into covered
      from appointment_services s
      join client_packages p on p.id = appt.client_package_id
     where s.appointment_id = appt.id and s.service_id = any(p.service_ids);
  end if;
  -- Valor recebido: o informado pela profissional ou, sem ele, o que faltava pagar
  due := coalesce(p_amount, greatest(appt.total_price - covered, 0));

  if due > 0 and p_payment_method is null then
    raise exception 'Escolha a forma de pagamento';
  end if;

  -- Atendimento de um dia que já passou: a receita entra no dia do atendimento
  select coalesce(nullif(timezone, ''), 'America/Sao_Paulo') into v_tz from profiles where id = auth.uid();
  v_tz := coalesce(v_tz, 'America/Sao_Paulo');
  if (appt.starts_at at time zone v_tz)::date < (now() at time zone v_tz)::date then
    v_when := appt.starts_at;
  end if;

  -- Conclui (o trigger dá baixa no crédito do pacote)
  update appointments set status = 'concluido' where id = appt.id;

  -- Nada recebido (pacote cobriu tudo ou cortesia): nada a lançar
  if due = 0 then
    delete from transactions where appointment_id = appt.id;
    return null;
  end if;

  insert into transactions (type, amount, category, description, payment_method, appointment_id, occurred_at)
  values ('receita', due, 'Serviço',
          (select string_agg(name, ' + ' order by position) from appointment_services where appointment_id = appt.id),
          p_payment_method, appt.id, v_when)
  on conflict (appointment_id) do update
     set amount = excluded.amount, payment_method = excluded.payment_method, occurred_at = excluded.occurred_at
  returning * into tx;

  return tx;
end;
$$;

grant execute on function complete_appointment(uuid, payment_method, numeric) to authenticated;
revoke execute on function complete_appointment(uuid, payment_method, numeric) from anon, public;

-- ---------------------------------------------------------------------
-- 4. Pacote: data do pagamento e correção depois da venda
-- ---------------------------------------------------------------------
alter table client_packages add column if not exists paid_at timestamptz;
update client_packages set paid_at = created_at where paid_at is null;
alter table client_packages alter column paid_at set default now();

drop function if exists sell_package_services(uuid, uuid[], text, int, numeric, payment_method, date);

create or replace function sell_package_services(
  p_client_id      uuid,
  p_service_ids    uuid[],
  p_name           text,
  p_total_sessions int,
  p_total_paid     numeric,
  p_payment_method payment_method,
  p_expires_at     date default null,
  p_paid_at        timestamptz default null
)
returns client_packages
language plpgsql security invoker as $$
declare
  pkg    client_packages;
  v_ids  uuid[];
  v_paid timestamptz := coalesce(p_paid_at, now());
begin
  if v_paid > now() + interval '1 day' then
    raise exception 'A data do pagamento não pode ser no futuro';
  end if;
  if p_total_paid is null or p_total_paid < 0 then
    raise exception 'O valor pago não pode ser negativo';
  end if;

  -- Sem repetidos, na ordem escolhida
  select array_agg(id order by pos) into v_ids
    from (select distinct on (id) id, pos from unnest(p_service_ids) with ordinality as t(id, pos) order by id, pos) x;
  if coalesce(array_length(v_ids, 1), 0) = 0 then
    raise exception 'Escolha pelo menos um serviço';
  end if;
  if (select count(*) from services where id = any(v_ids) and owner_id = auth.uid()) <> array_length(v_ids, 1) then
    raise exception 'Serviços não encontrados';
  end if;

  insert into client_packages (client_id, service_id, service_ids, name, total_sessions, total_paid, payment_method, expires_at, paid_at)
  values (p_client_id, v_ids[1], v_ids, p_name, p_total_sessions, p_total_paid, p_payment_method, p_expires_at, v_paid)
  returning * into pkg;

  if p_total_paid > 0 then
    insert into transactions (type, amount, category, description, payment_method, client_package_id, occurred_at)
    values ('receita', p_total_paid, 'Pacote',
            p_name || ' — ' || (select name from clients where id = p_client_id),
            p_payment_method, pkg.id, v_paid);
  end if;

  return pkg;
end;
$$;

grant execute on function sell_package_services(uuid, uuid[], text, int, numeric, payment_method, date, timestamptz) to authenticated;
revoke execute on function sell_package_services(uuid, uuid[], text, int, numeric, payment_method, date, timestamptz) from anon, public;

-- Corrigir valor pago, forma e data de um pacote já vendido (a receita acompanha)
create or replace function update_package_payment(
  p_package_id     uuid,
  p_total_paid     numeric,
  p_payment_method payment_method,
  p_paid_at        timestamptz
)
returns client_packages
language plpgsql security invoker as $$
declare
  pkg client_packages;
begin
  if p_total_paid is null or p_total_paid < 0 then
    raise exception 'O valor pago não pode ser negativo';
  end if;
  if p_paid_at is null or p_paid_at > now() + interval '1 day' then
    raise exception 'A data do pagamento não pode ser no futuro';
  end if;

  update client_packages
     set total_paid = p_total_paid, payment_method = p_payment_method, paid_at = p_paid_at
   where id = p_package_id and owner_id = auth.uid()
  returning * into pkg;
  if pkg.id is null then
    raise exception 'Pacote não encontrado';
  end if;

  -- A receita da venda é refeita com os dados novos (a taxa da maquininha é recalculada pelo trigger)
  delete from transactions where client_package_id = pkg.id;
  if p_total_paid > 0 then
    insert into transactions (type, amount, category, description, payment_method, client_package_id, occurred_at)
    values ('receita', p_total_paid, 'Pacote',
            pkg.name || ' — ' || (select name from clients where id = pkg.client_id),
            p_payment_method, pkg.id, p_paid_at);
  end if;

  return pkg;
end;
$$;

grant execute on function update_package_payment(uuid, numeric, payment_method, timestamptz) to authenticated;
revoke execute on function update_package_payment(uuid, numeric, payment_method, timestamptz) from anon, public;

-- Atualiza o cache do PostgREST (funções e colunas novas visíveis na hora)
notify pgrst, 'reload schema';
