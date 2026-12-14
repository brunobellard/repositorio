-- Correção: remarcar (mudar só o horário, sem trocar os serviços) zerava o valor do atendimento.
-- Sem serviços novos, v_price fica nulo, e greatest(nulo, 0) no Postgres dá 0 (ignora o nulo),
-- então o coalesce nunca chegava a manter o valor antigo. Agora, sem serviços novos, o valor fica como estava.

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
      total_price = case when v_price is null then a.total_price
                         else greatest(v_price + a.travel_fee + a.price_adjustment, 0) end,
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

-- Reparo: atendimentos ainda em aberto que ficaram com valor zero por causa do erro.
-- Recalcula pelos serviços + deslocamento + ajuste combinado. Quem combinou valor zero de propósito
-- tem o ajuste que zera a conta e continua com zero.
update appointments a set total_price = calc.total
  from (
    select ap.id,
           greatest(coalesce((select sum(s.price) from appointment_services s where s.appointment_id = ap.id), 0)
                    + ap.travel_fee + ap.price_adjustment, 0) as total
      from appointments ap
     where ap.total_price = 0 and ap.status in ('pendente', 'confirmado')
  ) calc
 where a.id = calc.id and calc.total > 0;
