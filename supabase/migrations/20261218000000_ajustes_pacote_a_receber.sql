-- Ajustes do pacote a receber (BUG-029 e notas do QA)
--
-- 1. update_package_payment: num pacote com parcelas, o preço fica fixo.
--    Pagou mais na venda: a diferença sai das parcelas, começando pela última
--    (as que zeram saem). Pagou menos: a diferença entra na última parcela.
--    O valor pago na venda não pode passar do preço do pacote.
-- 2. set_balance_due_date: não aceita data prevista no passado.

create or replace function update_package_payment(
  p_package_id     uuid,
  p_total_paid     numeric,
  p_payment_method payment_method,
  p_paid_at        timestamptz
)
returns client_packages
language plpgsql security invoker as $$
declare
  pkg      client_packages;
  v_old    numeric(10,2);
  v_diff   numeric(10,2);
  v_parcel numeric(10,2);
  v_take   numeric(10,2);
  e        client_balance_entries;
begin
  if p_total_paid is null or p_total_paid < 0 then
    raise exception 'O valor pago não pode ser negativo';
  end if;
  if p_paid_at is null or p_paid_at > now() + interval '1 day' then
    raise exception 'A data do pagamento não pode ser no futuro';
  end if;

  select * into pkg from client_packages
   where id = p_package_id and owner_id = auth.uid()
   for update;
  if pkg.id is null then
    raise exception 'Pacote não encontrado';
  end if;
  v_old := pkg.total_paid;
  v_diff := round(p_total_paid, 2) - v_old;

  select coalesce(-sum(amount), 0) into v_parcel
    from client_balance_entries
   where client_package_id = pkg.id and kind = 'pacote';

  -- Pacote com parcelas: o preço (pago na venda + parcelas) não muda
  if v_parcel > 0 and v_diff <> 0 then
    if v_diff > v_parcel then
      raise exception 'O valor pago na venda não pode passar do preço do pacote (R$ %)',
        replace(to_char(v_old + v_parcel, 'FM9999990.00'), '.', ',');
    end if;

    if v_diff > 0 then
      -- Pagou mais na venda: abate das parcelas, da última para a primeira
      for e in
        select * from client_balance_entries
         where client_package_id = pkg.id and kind = 'pacote'
         order by due_date desc nulls first, occurred_at desc, id desc
      loop
        exit when v_diff <= 0;
        v_take := least(v_diff, -e.amount);
        if v_take >= -e.amount then
          delete from client_balance_entries where id = e.id;
        else
          update client_balance_entries set amount = amount + v_take where id = e.id;
        end if;
        v_diff := v_diff - v_take;
      end loop;
    else
      -- Pagou menos na venda: a diferença entra na última parcela
      update client_balance_entries
         set amount = amount + v_diff
       where id = (
         select id from client_balance_entries
          where client_package_id = pkg.id and kind = 'pacote'
          order by due_date desc nulls first, occurred_at desc, id desc
          limit 1
       );
    end if;
  end if;

  update client_packages
     set total_paid = p_total_paid, payment_method = p_payment_method, paid_at = p_paid_at
   where id = pkg.id
  returning * into pkg;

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

-- Data prevista: só hoje ou adiante (no fuso do perfil)
create or replace function set_balance_due_date(p_entry_id uuid, p_due_date date)
returns client_balance_entries
language plpgsql security invoker as $$
declare
  e    client_balance_entries;
  v_tz text;
begin
  select coalesce(nullif(timezone, ''), 'America/Sao_Paulo') into v_tz from profiles where id = auth.uid();
  if p_due_date is not null and p_due_date < (now() at time zone coalesce(v_tz, 'America/Sao_Paulo'))::date then
    raise exception 'A data prevista não pode ser no passado';
  end if;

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

notify pgrst, 'reload schema';
