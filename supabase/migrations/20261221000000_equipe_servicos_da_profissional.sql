-- Equipe (BUG-031): a profissional só atende os serviços que faz.
--
-- Confere cada serviço gravado num atendimento com profissional: se ela tem uma lista de
-- serviços (service_ids) e o serviço não está nela, o banco recusa.
-- Exceção: continuação de uma série que já tinha esse serviço com ela (a série segue como foi
-- combinada, mesmo que a lista dela mude depois).
-- A troca de profissional sem mudar serviços é conferida no app.

create or replace function appointment_services_check_professional()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pro   uuid;
  v_group uuid;
  v_list  uuid[];
begin
  select a.professional_id, a.recurrence_group_id into v_pro, v_group
    from appointments a where a.id = new.appointment_id;
  if v_pro is null then
    return new;
  end if;
  select service_ids into v_list from professionals where id = v_pro;
  if v_list is null or cardinality(v_list) = 0 or new.service_id = any(v_list) then
    return new;
  end if;
  if v_group is not null and exists (
       select 1 from appointments a join appointment_services s on s.appointment_id = a.id
        where a.recurrence_group_id = v_group and a.id <> new.appointment_id
          and a.professional_id = v_pro and s.service_id = new.service_id) then
    return new;
  end if;
  raise exception 'Essa profissional não faz o serviço %', new.name;
end;
$$;
revoke execute on function appointment_services_check_professional() from public, anon, authenticated;

drop trigger if exists appointment_services_professional on appointment_services;
create trigger appointment_services_professional before insert on appointment_services
  for each row execute function appointment_services_check_professional();
