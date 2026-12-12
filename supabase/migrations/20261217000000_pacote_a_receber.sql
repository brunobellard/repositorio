-- =====================================================================
-- Pacote a receber e dívidas com data prevista
--
-- Um pacote pode ser vendido "a receber" (ou com uma parte paga na hora):
-- o que falta vira parcelas no saldo da cliente (kind 'pacote'), cada uma
-- com a data prevista para receber (due_date). "Fica devendo" num
-- atendimento também pode ter data prevista.
--
-- O preço do pacote = valor pago na venda (client_packages.total_paid)
--                     + soma das parcelas a receber.
-- Os pagamentos chegam pelo "Registrar pagamento" (kind 'pagamento') e
-- quitam primeiro a parcela/dívida mais antiga (calculado no app).
-- Financeiro: a receita conta no dia em que o dinheiro entra.
-- =====================================================================

alter table client_balance_entries add column if not exists due_date date;
alter table client_balance_entries add column if not exists client_package_id uuid
  references client_packages (id) on delete cascade;
create index if not exists client_balance_package_idx on client_balance_entries (client_package_id);
create index if not exists client_balance_due_idx on client_balance_entries (owner_id, due_date);

alter table client_balance_entries drop constraint if exists client_balance_entries_kind_check;
alter table client_balance_entries add constraint client_balance_entries_kind_check
  check (kind in ('credito', 'divida', 'uso_credito', 'pagamento', 'pacote'));

do $$
begin
  begin alter table client_balance_entries add constraint balance_package_same_owner
    foreign key (client_package_id, owner_id) references client_packages (id, owner_id); exception when duplicate_object then null; end;
end $$;

-- ---------------------------------------------------------------------
-- Vender pacote: pago agora, a receber ou uma parte paga
--   p_total_paid   o que entrou na venda (0 = nada)
--   p_receivables  parcelas a receber: [{"amount": 100, "due_date": "2027-01-10"}, ...]
-- ---------------------------------------------------------------------
drop function if exists sell_package_services(uuid, uuid[], text, int, numeric, payment_method, date, timestamptz);

create or replace function sell_package_services(
  p_client_id      uuid,
  p_service_ids    uuid[],
  p_name           text,
  p_total_sessions int,
  p_total_paid     numeric,
  p_payment_method payment_method,
  p_expires_at     date default null,
  p_paid_at        timestamptz default null,
  p_receivables    jsonb default null
)
returns client_packages
language plpgsql security invoker as $$
declare
  pkg    client_packages;
  v_ids  uuid[];
  v_paid timestamptz := coalesce(p_paid_at, now());
  v_tz   text;
  v_today date;
  r      jsonb;
  v_amt  numeric(10,2);
  v_due  date;
begin
  if v_paid > now() + interval '1 day' then
    raise exception 'A data do pagamento não pode ser no futuro';
  end if;
  if p_total_paid is null or p_total_paid < 0 then
    raise exception 'O valor pago não pode ser negativo';
  end if;

  select coalesce(nullif(timezone, ''), 'America/Sao_Paulo') into v_tz from profiles where id = auth.uid();
  v_today := (now() at time zone coalesce(v_tz, 'America/Sao_Paulo'))::date;

  if p_receivables is not null then
    if jsonb_typeof(p_receivables) <> 'array' or jsonb_array_length(p_receivables) > 24 then
      raise exception 'Parcelas inválidas';
    end if;
    for r in select * from jsonb_array_elements(p_receivables) loop
      v_amt := (r->>'amount')::numeric;
      v_due := (r->>'due_date')::date;
      if v_amt is null or v_amt <= 0 then
        raise exception 'O valor de cada parcela tem que ser maior que zero';
      end if;
      if v_due is null or v_due < v_today then
        raise exception 'A data prevista para receber não pode estar no passado';
      end if;
    end loop;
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

  -- O que falta pagar: parcelas no saldo da cliente, com a data prevista
  if p_receivables is not null then
    insert into client_balance_entries (client_id, amount, kind, client_package_id, due_date, occurred_at)
    select p_client_id, -((x->>'amount')::numeric), 'pacote', pkg.id, (x->>'due_date')::date, now()
      from jsonb_array_elements(p_receivables) x;
  end if;

  return pkg;
end;
$$;

grant execute on function sell_package_services(uuid, uuid[], text, int, numeric, payment_method, date, timestamptz, jsonb) to authenticated;
revoke execute on function sell_package_services(uuid, uuid[], text, int, numeric, payment_method, date, timestamptz, jsonb) from anon, public;

-- ---------------------------------------------------------------------
-- Mudar a data prevista de uma parcela ou dívida
-- ---------------------------------------------------------------------
create or replace function set_balance_due_date(p_entry_id uuid, p_due_date date)
returns client_balance_entries
language plpgsql security invoker as $$
declare
  e client_balance_entries;
begin
  update client_balance_entries
     set due_date = p_due_date
   where id = p_entry_id and owner_id = auth.uid() and kind in ('divida', 'pacote')
  returning * into e;
  if e.id is null then
    raise exception 'Valor a receber não encontrado';
  end if;
  if e.kind = 'pacote' and p_due_date is null then
    raise exception 'A parcela precisa de uma data prevista';
  end if;
  return e;
end;
$$;
grant execute on function set_balance_due_date(uuid, date) to authenticated;
revoke execute on function set_balance_due_date(uuid, date) from anon, public;

-- ---------------------------------------------------------------------
-- Concluir: "Fica devendo" pode ter data prevista (p_due_date)
-- ---------------------------------------------------------------------
drop function if exists complete_appointment(uuid, payment_method, numeric, numeric, text);

create or replace function complete_appointment(
  p_appointment_id uuid,
  p_payment_method payment_method default null,
  p_amount         numeric default null,
  p_credit_used    numeric default 0,
  p_leftover       text default null,
  p_due_date       date default null
)
returns transactions
language plpgsql security invoker as $$
declare
  appt       appointments;
  tx         transactions;
  covered    numeric(10,2) := 0;
  base_due   numeric(10,2);
  v_credit   numeric(10,2) := coalesce(p_credit_used, 0);
  v_received numeric(10,2);
  v_diff     numeric(10,2);
  v_balance  numeric(10,2);
  v_tz       text;
  v_when     timestamptz := now();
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
  if v_credit < 0 then
    raise exception 'O crédito usado não pode ser negativo';
  end if;
  if p_leftover is not null and p_leftover not in ('credito', 'divida') then
    raise exception 'Opção inválida para a diferença';
  end if;

  select coalesce(nullif(timezone, ''), 'America/Sao_Paulo') into v_tz from profiles where id = auth.uid();
  v_tz := coalesce(v_tz, 'America/Sao_Paulo');
  if p_due_date is not null and p_due_date < (now() at time zone v_tz)::date then
    raise exception 'A data prevista para receber não pode estar no passado';
  end if;

  -- Valor já pago no pacote: o preço de uma sessão de cada serviço do pacote
  if appt.client_package_id is not null then
    select coalesce(sum(s.price), 0)
      into covered
      from appointment_services s
      join client_packages p on p.id = appt.client_package_id
     where s.appointment_id = appt.id and s.service_id = any(p.service_ids);
  end if;
  base_due := greatest(appt.total_price - covered, 0);

  -- Concluir de novo: refaz os movimentos deste atendimento do zero
  delete from client_balance_entries where appointment_id = appt.id;

  if v_credit > 0 then
    if v_credit > base_due then
      raise exception 'O crédito usado é maior que o valor do atendimento';
    end if;
    select coalesce(sum(amount), 0) into v_balance
      from client_balance_entries where client_id = appt.client_id and owner_id = auth.uid();
    if v_credit > v_balance then
      raise exception 'A cliente não tem crédito suficiente';
    end if;
  end if;

  v_received := coalesce(p_amount, base_due - v_credit);
  v_diff := v_received + v_credit - base_due;

  if v_received > 0 and p_payment_method is null then
    raise exception 'Escolha a forma de pagamento';
  end if;

  -- Atendimento de um dia que já passou: a receita entra no dia do atendimento
  if (appt.starts_at at time zone v_tz)::date < (now() at time zone v_tz)::date then
    v_when := appt.starts_at;
  end if;

  -- Conclui (o trigger dá baixa no crédito do pacote)
  update appointments set status = 'concluido' where id = appt.id;

  -- Receita: o dinheiro recebido agora (nada recebido: nada a lançar)
  if v_received = 0 then
    delete from transactions where appointment_id = appt.id;
  else
    insert into transactions (type, amount, category, description, payment_method, appointment_id, occurred_at)
    values ('receita', v_received, 'Serviço',
            (select string_agg(name, ' + ' order by position) from appointment_services where appointment_id = appt.id),
            p_payment_method, appt.id, v_when)
    on conflict (appointment_id) do update
       set amount = excluded.amount, payment_method = excluded.payment_method, occurred_at = excluded.occurred_at
    returning * into tx;
  end if;

  -- Movimentos do saldo
  if v_credit > 0 then
    insert into client_balance_entries (client_id, amount, kind, appointment_id, occurred_at)
    values (appt.client_id, -v_credit, 'uso_credito', appt.id, v_when);
  end if;
  if p_leftover = 'credito' and v_diff > 0 then
    insert into client_balance_entries (client_id, amount, kind, appointment_id, transaction_id, occurred_at)
    values (appt.client_id, v_diff, 'credito', appt.id, tx.id, v_when);
  elsif p_leftover = 'divida' and v_diff < 0 then
    insert into client_balance_entries (client_id, amount, kind, appointment_id, due_date, occurred_at)
    values (appt.client_id, v_diff, 'divida', appt.id, p_due_date, v_when);
  end if;

  return tx;
end;
$$;

grant execute on function complete_appointment(uuid, payment_method, numeric, numeric, text, date) to authenticated;
revoke execute on function complete_appointment(uuid, payment_method, numeric, numeric, text, date) from anon, public;

-- Atualiza o cache do PostgREST (funções e colunas novas visíveis na hora)
notify pgrst, 'reload schema';
