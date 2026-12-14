-- Plano Empresarial, fase 3: comissão de cada profissional
--
-- 1. professionals.commission_percent: % sobre o valor dos serviços dos atendimentos concluídos
--    (sem a taxa de deslocamento). 0 = sem comissão.
-- 2. transactions.professional_id: despesa de comissão paga a uma profissional
--    (aparece no Financeiro como "Comissão · Ana").

alter table professionals
  add column if not exists commission_percent numeric(5,2) not null default 0;
do $$ begin
  alter table professionals add constraint professionals_commission_range
    check (commission_percent between 0 and 100);
exception when duplicate_object then null; end $$;

alter table transactions add column if not exists professional_id uuid;

do $$ begin
  -- Profissional apagada: a despesa fica, só perde o vínculo
  alter table transactions add constraint transactions_professional_same_owner
    foreign key (professional_id, owner_id) references professionals (id, owner_id)
    on delete set null (professional_id);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table transactions add constraint transactions_professional_only_expense
    check (professional_id is null or type = 'despesa');
exception when duplicate_object then null; end $$;

create index if not exists transactions_professional_idx on transactions (professional_id) where professional_id is not null;

notify pgrst, 'reload schema';
