-- =====================================================================
-- Bellaflow — Excluir serviço (inclusive os que já foram usados)
--
-- Como aplicar: Supabase Dashboard > SQL Editor > colar e executar.
-- Pode ser executado mais de uma vez sem problema.
-- RODAR ANTES do deploy do app com o botão de excluir na lista de serviços.
--
-- Antes, um serviço que já aparecia em algum agendamento ou pacote não podia
-- ser excluído (o banco protege o histórico), só desativado, e ficava para
-- sempre na lista. Agora:
--   - Nunca usado: é apagado de verdade.
--   - Já usado: sai da lista e de todos os lugares de agendar (fica desativado
--     e marcado como removido), mas os agendamentos, pacotes e o financeiro
--     antigos continuam com o nome e o preço.
-- =====================================================================

alter table services add column if not exists removed_at timestamptz;

create or replace function delete_service(p_id uuid)
returns text
language plpgsql security invoker as $$
begin
  if not exists (select 1 from services where id = p_id and owner_id = auth.uid()) then
    raise exception 'Serviço não encontrado';
  end if;

  if exists (select 1 from appointment_services where service_id = p_id)
     or exists (select 1 from client_packages where service_id = p_id or p_id = any(service_ids)) then
    update services set active = false, removed_at = now() where id = p_id and owner_id = auth.uid();
    return 'removido';
  end if;

  delete from services where id = p_id and owner_id = auth.uid();
  return 'excluido';
end;
$$;

grant execute on function delete_service(uuid) to authenticated;
revoke execute on function delete_service(uuid) from anon, public;

notify pgrst, 'reload schema';
