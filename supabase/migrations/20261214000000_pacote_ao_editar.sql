-- =====================================================================
-- Bellaflow — Usar crédito de pacote ao editar um agendamento
--
-- Como aplicar: Supabase Dashboard > SQL Editor > colar e executar.
-- Pode ser executado mais de uma vez sem problema.
-- RODAR ANTES do deploy do app com "Usar crédito do pacote" na edição.
--
-- Antes, só dava para escolher o pacote ao criar o agendamento. Agora, ao
-- editar um agendamento em aberto, dá para passar a usar (ou deixar de usar)
-- o crédito de um pacote da mesma cliente. As regras são as mesmas da criação:
-- mesma cliente, pacote ativo e dentro da validade, com todos os serviços do
-- pacote no agendamento e com sessão livre.
-- =====================================================================

create or replace function set_appointment_package(p_appointment_id uuid, p_package_id uuid)
returns appointments
language plpgsql security invoker as $$
declare
  a        appointments;
  pkg      client_packages;
  v_ids    uuid[];
  v_today  date;
begin
  select * into a from appointments
   where id = p_appointment_id and owner_id = auth.uid()
   for update;
  if a.id is null then
    raise exception 'Agendamento não encontrado';
  end if;
  if a.status in ('concluido', 'cancelado') then
    raise exception 'Só dá para mudar o pacote de um agendamento em aberto';
  end if;

  -- Deixar de usar o pacote: o crédito volta para o saldo
  if p_package_id is null then
    update appointments set client_package_id = null where id = a.id returning * into a;
    return a;
  end if;

  select * into pkg from client_packages
   where id = p_package_id and owner_id = auth.uid()
   for update;
  if pkg.id is null or pkg.client_id <> a.client_id then
    raise exception 'Pacote não encontrado para esta cliente';
  end if;

  select array_agg(service_id) into v_ids from appointment_services where appointment_id = a.id;
  if not (pkg.service_ids <@ coalesce(v_ids, '{}')) then
    raise exception 'O atendimento precisa ter todos os serviços do pacote';
  end if;

  -- "Hoje" no fuso do estúdio (o banco roda em UTC)
  select (now() at time zone coalesce(nullif(timezone, ''), 'America/Sao_Paulo'))::date
    into v_today from profiles where id = auth.uid();
  if pkg.status <> 'active' or (pkg.expires_at is not null and pkg.expires_at < coalesce(v_today, current_date)) then
    raise exception 'Pacote vencido ou encerrado';
  end if;

  -- Já está neste pacote: nada a fazer
  if a.client_package_id = pkg.id then
    return a;
  end if;

  if pkg.total_sessions - pkg.used_sessions - (
       select count(*) from appointments x
        where x.client_package_id = pkg.id and x.status not in ('concluido', 'cancelado')
     ) < 1 then
    raise exception 'O pacote não tem mais sessões disponíveis';
  end if;

  update appointments set client_package_id = pkg.id where id = a.id returning * into a;
  return a;
end;
$$;

grant execute on function set_appointment_package(uuid, uuid) to authenticated;
revoke execute on function set_appointment_package(uuid, uuid) from anon, public;

notify pgrst, 'reload schema';
