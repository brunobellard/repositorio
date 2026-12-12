-- =====================================================================
-- Saldo da cliente: crédito (pagou a mais e guardou) e dívida (pagou a menos)
--
-- Cada movimento fica em client_balance_entries; o saldo é a soma:
--   positivo = a favor da cliente, negativo = a cliente deve.
--   credito     (+) sobra de um pagamento, guardada para a próxima vez
--   divida      (−) parte do atendimento que ficou para pagar depois
--   uso_credito (−) crédito usado para pagar um atendimento
--   pagamento   (+) dinheiro recebido depois (abate a dívida ou vira crédito)
--
-- Financeiro: conta o dinheiro no dia em que ele entra. O valor recebido
-- inteiro é receita (mesmo a parte guardada como crédito); usar o crédito
-- depois não gera receita nova; a dívida só vira receita quando é paga.
-- =====================================================================

create table if not exists client_balance_entries (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null default auth.uid() references profiles (id) on delete cascade,
  client_id      uuid not null references clients (id) on delete cascade,
  amount         numeric(10,2) not null check (amount <> 0),
  kind           text not null check (kind in ('credito', 'divida', 'uso_credito', 'pagamento')),
  appointment_id uuid references appointments (id) on delete cascade,
  transaction_id uuid references transactions (id) on delete cascade,
  note           text,
  occurred_at    timestamptz not null default now(),
  created_at     timestamptz not null default now()
);
create index if not exists client_balance_owner_client_idx on client_balance_entries (owner_id, client_id);
create index if not exists client_balance_appointment_idx on client_balance_entries (appointment_id);

-- Mesma blindagem das outras tabelas: só vê e mexe no que é seu, e não aponta para dados de outra conta
alter table client_balance_entries enable row level security;
drop policy if exists "dados próprios" on client_balance_entries;
create policy "dados próprios" on client_balance_entries as permissive for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
do $$
begin
  begin alter table client_balance_entries add constraint balance_client_same_owner
    foreign key (client_id, owner_id) references clients (id, owner_id); exception when duplicate_object then null; end;
  begin alter table client_balance_entries add constraint balance_appt_same_owner
    foreign key (appointment_id, owner_id) references appointments (id, owner_id); exception when duplicate_object then null; end;
end $$;
revoke all on client_balance_entries from anon;

-- ---------------------------------------------------------------------
-- Saldo atual de uma cliente
-- ---------------------------------------------------------------------
create or replace function client_balance(p_client_id uuid)
returns numeric
language sql stable security invoker as $$
  select coalesce(sum(amount), 0)::numeric(10,2)
    from client_balance_entries
   where client_id = p_client_id and owner_id = auth.uid();
$$;
grant execute on function client_balance(uuid) to authenticated;
revoke execute on function client_balance(uuid) from anon, public;

-- ---------------------------------------------------------------------
-- Desfazer a conclusão (ou cancelar) apaga o crédito, a dívida e o uso de crédito
-- que vieram daquele atendimento
-- ---------------------------------------------------------------------
create or replace function appointments_undo_balance()
returns trigger
language plpgsql security invoker as $$
begin
  if old.status = 'concluido' and new.status <> 'concluido' then
    delete from client_balance_entries where appointment_id = new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists appointments_undo_balance on appointments;
create trigger appointments_undo_balance
  after update of status on appointments
  for each row execute function appointments_undo_balance();

-- ---------------------------------------------------------------------
-- Concluir: valor recebido, crédito usado e o que fazer com a diferença
--   p_amount      dinheiro recebido agora (sem ele: o que faltava pagar, menos o crédito usado)
--   p_credit_used parte paga com o crédito da cliente
--   p_leftover    'credito' (guardar a sobra) ou 'divida' (a falta fica para depois);
--                 sem ele, a sobra é gorjeta/acréscimo e a falta é desconto (como antes)
-- ---------------------------------------------------------------------
drop function if exists complete_appointment(uuid, payment_method, numeric);

create or replace function complete_appointment(
  p_appointment_id uuid,
  p_payment_method payment_method default null,
  p_amount         numeric default null,
  p_credit_used    numeric default 0,
  p_leftover       text default null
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
  select coalesce(nullif(timezone, ''), 'America/Sao_Paulo') into v_tz from profiles where id = auth.uid();
  v_tz := coalesce(v_tz, 'America/Sao_Paulo');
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
    insert into client_balance_entries (client_id, amount, kind, appointment_id, occurred_at)
    values (appt.client_id, v_diff, 'divida', appt.id, v_when);
  end if;

  return tx;
end;
$$;

grant execute on function complete_appointment(uuid, payment_method, numeric, numeric, text) to authenticated;
revoke execute on function complete_appointment(uuid, payment_method, numeric, numeric, text) from anon, public;

-- ---------------------------------------------------------------------
-- Registrar pagamento da cliente (fora de um atendimento): entra como receita
-- na data informada e soma ao saldo (abate a dívida; o que passar vira crédito)
-- ---------------------------------------------------------------------
create or replace function register_client_payment(
  p_client_id      uuid,
  p_amount         numeric,
  p_payment_method payment_method,
  p_paid_at        timestamptz default null,
  p_note           text default null
)
returns client_balance_entries
language plpgsql security invoker as $$
declare
  v_client clients;
  v_paid   timestamptz := coalesce(p_paid_at, now());
  tx       transactions;
  e        client_balance_entries;
begin
  select * into v_client from clients where id = p_client_id and owner_id = auth.uid();
  if v_client.id is null then
    raise exception 'Cliente não encontrada';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Informe o valor recebido';
  end if;
  if p_payment_method is null then
    raise exception 'Escolha a forma de pagamento';
  end if;
  if v_paid > now() + interval '1 day' then
    raise exception 'A data do pagamento não pode ser no futuro';
  end if;

  insert into transactions (type, amount, category, description, payment_method, occurred_at)
  values ('receita', p_amount, 'Pagamento de cliente', 'Pagamento — ' || v_client.name, p_payment_method, v_paid)
  returning * into tx;

  insert into client_balance_entries (client_id, amount, kind, transaction_id, note, occurred_at)
  values (p_client_id, p_amount, 'pagamento', tx.id, nullif(trim(p_note), ''), v_paid)
  returning * into e;

  return e;
end;
$$;
grant execute on function register_client_payment(uuid, numeric, payment_method, timestamptz, text) to authenticated;
revoke execute on function register_client_payment(uuid, numeric, payment_method, timestamptz, text) from anon, public;

-- Apagar um pagamento lançado por engano: sai do Financeiro e do saldo juntos
create or replace function delete_client_payment(p_entry_id uuid)
returns void
language plpgsql security invoker as $$
declare
  e client_balance_entries;
begin
  select * into e from client_balance_entries where id = p_entry_id and owner_id = auth.uid();
  if e.id is null or e.kind <> 'pagamento' then
    raise exception 'Pagamento não encontrado';
  end if;
  delete from client_balance_entries where id = e.id;
  if e.transaction_id is not null then
    delete from transactions where id = e.transaction_id;
  end if;
end;
$$;
grant execute on function delete_client_payment(uuid) to authenticated;
revoke execute on function delete_client_payment(uuid) from anon, public;

notify pgrst, 'reload schema';
