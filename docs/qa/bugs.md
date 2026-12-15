# Bugs encontrados

Formato: ID · severidade · onde · passos · esperado × obtido · evidência · status.
Evidências em `docs/qa/evidencias/` (sem dados de clientes reais).

---

## BUG-001 · Alta · Termos de Uso e Política de Privacidade com dados fictícios
**Onde:** `/termos` e `/privacidade` (web e app) — `src/constants/legal.ts`
**Passos:**
1. Abrir https://projeto-app-beleza.expo.app/termos
2. Ler o primeiro parágrafo; abrir `/privacidade` e procurar o e-mail de contato.

**Esperado:** razão social, CPF/CNPJ e e-mail de contato reais (exigência da LGPD e das lojas Apple/Google para o canal do titular dos dados).
**Obtido:** "Agenda Beleza Tecnologia Ltda. (CPF/CNPJ **00.000.000/0001-00**)" e contato **contato@agendabeleza.example** (domínio que não recebe e-mail).
**Evidência:** [bug-001-termos-cnpj.png](evidencias/bug-001-termos-cnpj.png)
**Correção sugerida:** preencher `LEGAL_INFO` com os dados reais (ou deixar `document` vazio para não exibir) e um e-mail que funcione.
**Correção (20/11/2026):** CNPJ real (68.947.841/0001-44) e e-mail de contato provisório em `LEGAL_INFO`; data de atualização dos textos: 20 de novembro de 2026. Conferido localmente em /termos e /privacidade.
**Razão social:** DataCore Intelligence (informada pelo responsável). Conferido localmente: Termos e Privacidade mostram "DataCore Intelligence (CPF/CNPJ 68.947.841/0001-44)".
**Antes de publicar nas lojas:** trocar o e-mail provisório pelo de contato definitivo.
**Reteste em produção (20/11/2026):** /termos e /privacidade mostram "DataCore Intelligence (CPF/CNPJ 68.947.841/0001-44)", o e-mail de contato provisório e "Última atualização: 20 de novembro de 2026"; nenhum dado fictício restante.
**Reteste em produção (29/11/2026, commit 2b4eeb8):** /termos e /privacidade mostram a empresa "DataCore Solutions" (CPF/CNPJ 68.947.841/0001-44) e o e-mail definitivo contato@datacoresolutions.com.br; nenhum dado fictício ou provisório restante.
**Status:** fechado.

---

## BUG-002 · Média · Endereço inexistente mostra página técnica em inglês com mapa de rotas
**Onde:** site web (Expo Router, falta `src/app/+not-found.tsx`)
**Passos:**
1. Abrir https://projeto-app-beleza.expo.app/rota-que-nao-existe

**Esperado:** página em português ("Página não encontrada") com botão para voltar ao início.
**Obtido:** tela preta "Unmatched Route — Page could not be found." com link **Sitemap**, que lista todas as telas do app para qualquer visitante.
**Evidência:** [bug-002-rota-inexistente.jpg](evidencias/bug-002-rota-inexistente.jpg)
**Correção:** `src/app/+not-found.tsx` (página em português com "Ir para o início") e `src/app/_sitemap.tsx` (o mapa de telas deixa de existir e responde como página inexistente).
**Reteste (local, 20/11/2026):** `/rota-que-nao-existe` e `/_sitemap` mostram "Página não encontrada" — [bug-002-corrigido.jpg](evidencias/bug-002-corrigido.jpg).
**Reteste em produção (20/11/2026):** `/rota-que-nao-existe` e `/_sitemap` mostram "Página não encontrada"; "Ir para o início" leva ao login.
**Observação:** o endereço do login fica com `?not-found=rota-que-nao-existe` (comportamento do Expo Router, sem efeito para a pessoa).
**Status:** corrigido e conferido em produção.

---

## BUG-003 · Baixa · Botões e links sem papel de "botão" para leitores de tela
**Onde:** login (Entrar, Criar conta, Esqueci minha senha) e demais telas — `Pressable` sem `accessibilityRole`
**Passos:**
1. Abrir `/login` com leitor de tela (TalkBack/VoiceOver) ou inspecionar a árvore de acessibilidade.

**Esperado:** "Entrar, botão"; campos anunciados pelo rótulo ("E-mail", "Senha").
**Obtido:** botões aparecem como elementos genéricos; campos são anunciados pelo exemplo ("voce@email.com", "Mínimo 6 caracteres"), não pelo rótulo.
**Evidência:** árvore de acessibilidade da página de login: `textbox "voce@email.com"`, botões como `generic`.
**Correção:** papéis e nomes em `Button`, `Chip`, `Segmented` (abas), `Fab` ("Novo agendamento", "Nova cliente", "Nova despesa"), `EmptyState`, `Field` e `SearchBar`; links do login e da tela "Esqueci minha senha"; aviso de erro do login anunciado ao aparecer.
**Reteste (local):** árvore do login agora mostra `tab "Entrar"`, `textbox "E-mail"`, `textbox "Senha"`, `button "Esqueci minha senha"`, `button "Entrar"`, `button "Ainda não tem conta? Criar conta"`.
**Correção (2ª parte):** os 97 botões restantes, em 28 arquivos, ganharam papel e nome: agenda (dias, horários, atendimentos, horários livres "Agendar às 09:00"), novo agendamento, ficha da cliente, ajustes, pacotes, primeiro acesso e link público (serviços, bairro, dias com data por extenso, horários, "Mês anterior/Próximo mês", "Voltar"). Itens escolhidos informam "selecionado"; o aceite dos Termos é uma caixa de seleção.
**Achado durante a correção:** o fundo escuro das janelas de baixo (Sheet, "Esqueci minha senha", excluir conta, bairro) era um único botão que engolia todo o conteúdo para o leitor de tela; agora o fundo e o painel não são agrupados e cada campo/botão é lido separadamente.
**Reteste em produção (20/11/2026):** mesma árvore de acessibilidade no login publicado.
**Reteste em produção (20/11/2026, 2ª parte):** janela "Esqueci minha senha" lida item a item (`textbox "E-mail"`, `button "Enviar link"`, botão "Cancelar"), sem o fundo agrupando o conteúdo; nenhum erro no console. Telas com login: conferir no celular com TalkBack/VoiceOver (roteiro-celular.md).
**Reteste no celular (20/11/2026, roteiro A2 com leitor de tela):** agenda ("Novo agendamento", dias por extenso, "Agendar às 09:00"), novo agendamento ("selecionado"/"indisponível"), janelas de baixo lidas item a item e aceite dos Termos como caixa de seleção: tudo ✅.
**Status:** fechado · conferido na web e no celular.

---

## BUG-004 · Baixa · Validação de e-mail só confere "@"
**Onde:** login e cadastro — `src/app/login.tsx` (`email.includes('@')`)
**Passos:** digitar `ana@` e uma senha de 6 caracteres.
**Esperado:** botão desabilitado até o e-mail ter formato válido (`nome@dominio.com`).
**Obtido:** botão habilitado; o erro só aparece depois de enviar ao servidor.
**Correção:** `isValidEmail` em `src/lib/format.ts`, usado no login, no cadastro e em "Esqueci minha senha".
**Reteste:** teste automático CT-FMT-06; na tela, "Enviar link" fica desabilitado com `ana@exemplo` e habilita com `ana@exemplo.com`.
**Status:** corrigido · publicado.

---

## BUG-005 · Média · Quatro funções internas podem ser executadas sem login
**Onde:** Supabase — migrações `20261203000000_historico_antigo_e_fila_offline.sql` (`client_history_summary`, `delete_package`, `create_offline_appointment`) e `20261121000000_planos_assinatura.sql` (`plan_rank`)
**Passos:**
1. SQL Editor: rodar a VAL-21 de `docs/qa/validacao-sql.sql`.
2. Ou, sem login (chave pública), chamar `rpc('create_offline_appointment', { p_appointment: {}, p_services: [] })`.

**Esperado:** recusa por permissão antes de rodar ("permission denied for function"), como já acontece com `anonymize_client`, `delete_account` e `purge_account_data`.
**Obtido:** a VAL-21 lista as quatro com veredito "PROBLEMA" (7 linhas no total: 3 do link público ok + 4 problemas). Sem login, as funções começam a rodar: `create_offline_appointment` devolve a validação interna "Escolha pelo menos um serviço."; `client_history_summary` e `delete_package` só param em "permission denied for table appointments / client_packages"; `plan_rank` responde normalmente (só converte o nome do plano em número, sem ler dados).
**Impacto hoje:** nenhum dado exposto nem alterado. `plan_rank` não lê tabelas; as outras três são `security invoker` e quem não está logado não tem acesso às tabelas (e o RLS ainda filtra por dono). Falta uma das camadas de proteção: se um dia uma tabela voltar a ser liberada ou uma função virar `security definer`, ficam abertas.
**Causa:** a migração 20261203 dá `grant execute ... to authenticated`, mas não faz `revoke ... from anon, public` (o padrão do Postgres libera para todos). `plan_rank` nunca teve revoke. As demais migrações fazem o revoke em cada função.
**Evidência:** resultado da VAL-21 em 20/11/2026 (só nomes de funções, sem dados de clientes) e o teste automático CT-SEG-11 (`npm run test:api -- -t CT-SEG-11`): 4 falhando, `anonymize_client` passando.
**Correção sugerida (sessão principal, nova migração):**
```sql
revoke execute on function public.client_history_summary() from public, anon;
revoke execute on function public.delete_package(uuid) from public, anon;
revoke execute on function public.create_offline_appointment(jsonb, jsonb) from public, anon;
revoke execute on function public.plan_rank(text) from public, anon;  -- usada só dentro de funções security definer e gatilhos
```
**Observação:** a VAL-21 também listava ~100 funções `gbt_*` e `*_dist` da extensão `btree_gist` (usada para impedir horários sobrepostos). Elas são internas do Postgres e foram retiradas da consulta. A primeira lista veio cortada pelo limite de 100 linhas do SQL Editor; a VAL-21 corrigida (20/11/2026) mostrou a lista completa: 7 linhas.
**Correção (20/11/2026):** migração `supabase/migrations/20261205000000_fechar_funcoes_sem_login.sql` com os 4 revokes (e grant para quem está logado). O app só chama as três funções com login (`src/data/store.tsx`); `plan_rank` é usada só dentro de funções security definer e por `payment_fee` (logado).
**Reteste:** depois da migração, CT-SEG-11 deve passar nas 5 funções e a VAL-21 não deve mostrar nenhuma linha "PROBLEMA".
**Reteste em produção (20/11/2026):** migração aplicada no SQL Editor. CT-SEG-11 passou nas 5 funções ("permission denied for function"); `npm run test:api` com 26 passando e nenhuma falha. VAL-21: 3 linhas, só as funções do link público ("ok"), nenhuma "PROBLEMA".
**Status:** fechado · corrigido e conferido em produção.

---

## BUG-006 · Alta · "Carregar dados de exemplo" põe CNPJ, razão social e endereço fictícios no link público e no comprovante
**Onde:** Ajustes > Carregar dados de exemplo — `src/data/store.tsx` (`loadExampleData`, usa `exampleStudio` de `src/data/mock.ts`)
**Passos:**
1. Conta com "Dados do estúdio" sem razão social, CPF/CNPJ, endereço e Instagram.
2. Ajustes > Carregar dados de exemplo > confirmar.
3. Abrir Ajustes > Dados do estúdio; abrir o link público `/agendar/<slug>`; enviar um comprovante.

**Esperado:** os exemplos criam só clientes, agendamentos e despesas, como diz a confirmação ("Serão criadas 12 clientes, agendamentos desta semana e algumas despesas…"). Dados do estúdio continuam vazios.
**Obtido:** os campos vazios recebem "Ana Lima Beleza e Estética LTDA", CNPJ 12.345.678/0001-90, "Rua Haddock Lobo, 595 – Cerqueira César – São Paulo/SP" e "@studioanalima". O link público mostra esse endereço e Instagram para as clientes, e o comprovante (`recibo.tsx`) mostra a razão social e o CNPJ fictícios. A confirmação não avisa, e não há como remover os exemplos depois.
**Impacto:** uma profissional que testou com exemplos e começou a usar de verdade sem preencher esses campos manda clientes reais para um endereço inexistente e emite comprovantes com CNPJ de outra empresa.
**Evidência:** conta de teste em 20/11/2026 — link público `/agendar/qa-estudio` exibindo o endereço e o Instagram de exemplo; Dados do estúdio com o CNPJ de exemplo. (Sem prints: a tela de Ajustes mostra o e-mail da conta.)
**Correção sugerida:** não preencher dados do estúdio nos exemplos (ou só nome/telefone de demonstração, nunca CNPJ e endereço); citar na confirmação tudo o que será criado; oferecer "Remover dados de exemplo".
**Correção (commit dbebce4):** `loadExampleData` não grava mais dados do estúdio (`exampleStudio` removido); a confirmação cita folgas e taxas e diz que os dados do estúdio não são alterados. Não implementado: "Remover dados de exemplo" (melhoria futura). Dados já gravados na conta de teste limpos pelo responsável com SQL.
**Reteste em produção (20/11/2026):** confirmação publicada com o texto novo; Dados do estúdio da conta de teste vazios; link público `/agendar/qa-estudio` sem endereço nem Instagram de exemplo. A carga ponta a ponta numa conta nova fica junto com o BUG-010.
**Reteste ponta a ponta (20/11/2026, conta nova no Free, Dados do estúdio vazios):** depois de "Carregar dados de exemplo", Dados do estúdio continuam vazios (razão social, CPF/CNPJ, endereço, Instagram).
**Status:** fechado · conferido em produção.

---

## BUG-007 · Média · Atendimento futuro pode ser marcado como concluído, e a receita entra com a data de hoje
**Onde:** detalhe do agendamento — `src/app/agendamento/[id].tsx` (`onStatus`) e `complete_appointment` no banco
**Passos:**
1. Criar agendamento para daqui a 3 dias (ex.: QA Ana, 23/11 13:00, Alongamento em gel R$ 160).
2. Abrir o agendamento > Status > Concluído > Pix.
3. Abrir Financeiro.

**Esperado:** aviso ("Este atendimento é só em 23/11. Concluir mesmo assim?") ou bloqueio até o horário do atendimento.
**Obtido:** conclui sem aviso; a receita "Alongamento em gel 20/11 13:27 · Pix + R$ 160,00" entra hoje e soma no "Faturamento do dia" (R$ 470 → R$ 630) de um serviço não feito. O mesmo aconteceu no teste R5 do roteiro: sessão de pacote de 21/11 concluída em 20/11. A cliente também fica sem "última visita" na lista, porque o concluído está no futuro.
**Observação:** desfazer a conclusão funciona e tira a receita (conferido).
**Correção sugerida:** confirmar antes de concluir um atendimento que ainda não começou (app) e, se fizer sentido, recusar no banco com mensagem clara.
**Correção (commit dbebce4):** concluir antes do horário pede confirmação ("Concluir mesmo assim"); o banco continua aceitando (fila offline e conclusão antecipada intencional).
**Reteste em produção (20/11/2026):** atendimento de 23/11 13:00 → Concluído mostra "Concluir antes do horário? Este atendimento está marcado para seg, 23 de novembro às 13:00. Ao concluir agora, a receita entra no Financeiro com a data de hoje." Respondendo não: nada muda. Respondendo sim: abre a forma de pagamento (nada lançado antes da escolha). Agendamento de teste cancelado em seguida.
**Status:** fechado · conferido em produção.

---

## BUG-008 · Média · Cadastro de cliente aceita WhatsApp incompleto
**Onde:** Clientes > Nova cliente — `src/app/clientes/nova.tsx` (`canSave` não confere o telefone)
**Passos:** Nome "QA Telefone Curto", WhatsApp `119` > Cadastrar cliente.
**Esperado:** "Cadastrar" desabilitado ou aviso "confira o WhatsApp" até ter 10 ou 11 dígitos (o link público já exige isso).
**Obtido:** cadastra com WhatsApp "119"; a ficha mostra o botão WhatsApp, que abre conversa com um número inexistente (lembretes e comprovantes não chegam).
**Evidência:** teste na conta de teste em 20/11/2026; cliente apagada em seguida.
**Correção sugerida:** validar 10–11 dígitos quando preenchido (mesma regra do link) e mostrar "WhatsApp — confira o número" no rótulo, como já é feito com e-mail e data.
**Correção (commit dbebce4):** WhatsApp preenchido precisa ter 10 ou 11 dígitos.
**Reteste em produção (20/11/2026):** com `119` e com 9 dígitos o rótulo vira "WhatsApp — confira o número (DDD + número)" e "Cadastrar cliente" fica desabilitado; com 10 dígitos habilita; vazio continua permitido.
**Status:** fechado · conferido em produção.

---

## BUG-009 · Baixa · Acessibilidade: nomes técnicos ou de exemplo em mais três lugares
**Onde:**
- Botão de voltar do cabeçalho (ex.: Nova cliente): lido como **"(tabs), back"** (nome técnico, em inglês).
- Link público, etapa "Seus dados": campos lidos pelo exemplo — `textbox "(11) 90000-0000"` e `textbox "Ex: quero fazer francesinha"` — em vez de "WhatsApp" e "Observação".
- Nova cliente: anotações técnicas lidas pelo exemplo ("Ex: alergia a cola…").

**Esperado:** "Voltar, botão"; campos anunciados pelo rótulo (mesma correção do BUG-003).
**Evidência:** árvore de acessibilidade em produção, 20/11/2026.
**Correção (commit dbebce4):** botão voltar do cabeçalho com nome "Voltar"; link público com rótulos; anotações técnicas com rótulo.
**Reteste em produção (20/11/2026):** árvore de acessibilidade — Nova cliente: `button "Voltar"` (e volta para Clientes), `textbox "Anotações técnicas (opcional)"`; link público "Seus dados": `textbox "Nome completo"`, `textbox "WhatsApp"`, `textbox "Observação (opcional)"`.
**Status:** fechado · conferido na web (no celular, conferir o "Voltar" no próximo roteiro A2).

---

## BUG-010 · Baixa · Dados de exemplo criam atendimentos com o estúdio fechado
**Onde:** `loadExampleData` / `mockAppointments`
**Passos:** carregar dados de exemplo; ver a agenda.
**Obtido:** atendimentos no domingo (dia fechado: "Estúdio fechado") e às 08:30, antes da abertura (09:00), dentro da faixa "FECHADO".
**Esperado:** exemplos dentro do expediente, para não parecer que o app deixa agendar com o estúdio fechado.
**Correção (commit dbebce4):** exemplos às 08:30 passaram para 09:00 e todo exemplo fora do expediente ou em folga é pulado (`fitsHours` em `loadExampleData`); a série de cílios procura um dia em que 14:00 caiba.
**Reteste (20/11/2026):** conferido no código. A carga ponta a ponta precisa de uma conta sem exemplos (a de teste já tem): fazer junto com a conta Free da seção G do roteiro.
**Reteste ponta a ponta (20/11/2026, conta nova, expediente Seg–Sáb 9h–18h com almoço):** os 6 atendimentos de exemplo criados no Free caem todos dentro do expediente (nenhum no domingo, antes das 9h ou no almoço).
**Status:** fechado · conferido em produção.

---

## Melhorias anotadas no exploratório (20/11/2026, sem bug)
- `/termos` e `/privacidade` abertos direto pelo link não têm botão para ir ao app (proposital no código; um link "Entrar no app" no rodapé evita o beco sem saída).
- Nova cliente: com nome de 1 letra o botão fica desabilitado sem dizer por quê (exige 2 letras).
- Agenda: atendimentos de 45 min ou menos não mostram valor nem status no cartão (só a cor da barra).
- Ajustes na web: "Avisar agendamentos online · Ativo, aguardando registro do aparelho" — no navegador o push nunca registra; o texto pode confundir.
- Depois de salvar um agendamento em outro dia, a agenda volta para hoje em vez de mostrar o dia do agendamento.

**Funcionou bem:** conflitos de horário e duração, dia fechado com "Agendar fora do expediente", folga, salvar/cancelar agendamento, desfazer conclusão (receita sai do Financeiro), lucro líquido com taxas, busca sem acento e por telefone, validação de e-mail e data na ficha, validação do link público (nome só com espaços e WhatsApp com 9 dígitos recusados). Nenhum erro no console.
**Limitação do ambiente:** o navegador embutido do app de testes bloqueia `window.confirm` (responde "não" sem mostrar). No Chrome e no celular a confirmação aparece normalmente; para testar no navegador embutido foi preciso simular o "OK".

---

## BUG-011 · Alta · Na web, conta nova cai nos Termos sem botão e não chega ao primeiro acesso
**Onde:** site — `src/app/_layout.tsx` (rotas protegidas) e `src/components/legal-page.tsx`
**Passos:**
1. No site, Criar conta com um e-mail novo.
2. Observar a tela depois do cadastro; depois abrir `https://projeto-app-beleza.expo.app/`.

**Esperado:** abrir o primeiro acesso (`/onboarding`, "Boas-vindas! 💅" com o aceite dos Termos).
**Obtido:** vai para `/termos` (página pública dos Termos, sem botão "Voltar" nem "Continuar"). Abrir `/` também redireciona para `/termos`. A pessoa fica presa: só digitando `/onboarding` na barra de endereço o primeiro acesso aparece e funciona.
**Diagnóstico:** sessão válida e perfil com `onboardingCompleted = false` no aparelho; a guarda `needsOnboarding` deveria liberar `onboarding`, mas o roteador cai na rota pública `termos`. No celular o `LegalPage` tem `<Redirect>` para esse caso ("Se o roteador cair aqui sozinho (ex: logo depois do cadastro)"); na web não tem.
**Evidência:** conta descartável de QA em 20/11/2026, navegador embutido; `/` → `/termos` repetidas vezes; `/onboarding` direto funciona.
**Correção sugerida:** na web, quando há sessão e falta o primeiro acesso (ou o aceite), `LegalPage` sem `from=app` redireciona para `/onboarding` (como no celular) ou mostra "Continuar"; investigar por que `/` não cai em `onboarding` com a guarda ligada.
**Correção:** commit 6139c2e (sessão principal).
**Reteste (20/11/2026, produção):** conta descartável nova criada no site abriu direto em "Boas-vindas! 💅" (primeiro acesso). Sem login, `/` e `/onboarding` levam ao `/login`. ✅
**Status:** fechado.

---

## BUG-012 · Baixa · Primeiro acesso no plano Free trava ao criar os 4 serviços da especialidade
**Onde:** `src/app/onboarding.tsx` (passo 2, cria `specialty.services` um a um) × limite do Free (3 serviços ativos, `enforce_free_active_services`)
**Passos:** conta no Free antes de concluir o primeiro acesso (ex.: teste grátis vencido ou plano trocado) > passo 2 > "Manicure & Nail Design" (4 serviços) > Continuar.
**Esperado:** avançar com os serviços que cabem no plano (ou só 3 pré-selecionados no Free), com aviso.
**Obtido:** o 4º serviço é recusado (aviso de limite) e a tela não avança; na segunda tentativa avança (já existem serviços) e a conta fica com 3 dos 4. Ajustes mostra "Serviços e preços · 3 ativos".
**Impacto:** baixo hoje, porque contas novas começam no teste do Intermediário; acontece se o primeiro acesso for feito já no Free.
**Correção:** commit 6139c2e (sessão principal).
**Reteste (21/11/2026, produção):** conta descartável nova, colocada no Free por SQL antes do passo 2 > "Manicure & Nail Design" (4 serviços) > Continuar. Avançou no primeiro toque para o passo 3, com o aviso "3 serviços cadastrados · O plano Free permite 3 serviços ativos. Você pode trocar ou ajustar em Ajustes > Serviços…". Depois de concluir, Ajustes mostra "Serviços e preços · 3 ativos". ✅
Melhoria (sem bug): no Free, o texto do passo 2 ainda diz "já deixamos 4 serviços cadastrados"; poderia avisar antes que o plano guarda 3.
**Status:** fechado.

---

## BUG-013 · Baixa · Acessibilidade: botões sem nome em "Dados do estúdio" e na janela de excluir conta
**Onde:** Ajustes > Dados do estúdio (ícones/botões sem rótulo) e janela "Excluir minha conta" (botão "Cancelar")
**Passos:** abrir Ajustes > Dados do estúdio > Excluir minha conta; ler a árvore de acessibilidade.
**Obtido:** quatro `button` sem nome na tela (um deles é o "Cancelar" da janela de exclusão); o leitor de tela diz só "botão".
**Esperado:** cada botão com nome ("Cancelar", e o nome da ação de cada ícone).
**Evidência:** árvore de acessibilidade em produção, 20/11/2026 (conta descartável).
**Correção:** commit 6139c2e (sessão principal).
**Reteste (20/11/2026, produção, conta de teste):** em Dados do estúdio todos os botões têm nome ("Voltar", "Escolher logo do estúdio", "Link de agendamento online, disponível a partir do plano Intermediário", "Excluir minha conta", "Salvar dados"); na janela de exclusão, "Excluir conta para sempre" e "Cancelar". A janela foi fechada por "Cancelar", sem excluir. ✅
Resta só o campo de digitar a confirmação, nomeado pelo texto de exemplo "EXCLUIR" (aceitável).
**Status:** fechado.

---

## BUG-014 · Baixa · Acessibilidade: interruptores (liga/desliga) sem nome
**Onde:** `src/components/ui.tsx` — componente `Toggle` (usado em login, primeiro acesso, Ajustes, Dados do estúdio, Horários, Regiões e Serviços)
**Passos:** Ajustes > ler a árvore de acessibilidade do interruptor de "Avisar agendamentos online".
**Obtido:** `switch "on"`: o leitor de tela diz só "ligado", sem dizer o que liga. O `Toggle` não recebe nem repassa `accessibilityLabel`.
**Esperado:** o nome da opção ("Avisar agendamentos online, ligado").
**Correção sugerida:** `Toggle` aceitar `label` e repassar como `accessibilityLabel` ao `Switch`; preencher em cada uso com o texto da linha.
**Evidência:** produção, 20/11/2026, navegador embutido (conta de teste).
**Correção:** commit 662c9ee (sessão principal): `Toggle` exige `label` e repassa como `accessibilityLabel`; o passo 2 do primeiro acesso usa o limite do plano no texto ("3 serviços" no Free).
**Reteste (21/11/2026, produção, conta de teste, árvore de acessibilidade):** Ajustes → `switch "Avisar agendamentos online"`; Horário de funcionamento → `"Segunda aberto"` … `"Domingo aberto"`; Serviços e preços → `"<serviço> ativo"` (8 interruptores, ex.: "Manicure ativo"). ✅
Dados do estúdio, com a conta de volta no Pro → `"Aprovação automática"`. ✅
Não vistos nesta conta (só aparecem em outra situação; nomes conferidos no código): "Região ativa" (atendimento a domicílio), "Entrar com digital/Face ID" (só no celular), "Pausa para almoço" (primeiro acesso).
**Status:** fechado.

---

## BUG-015 · Média · Não dá para marcar atendimento depois das 22:00 (nem que atravesse a meia-noite)
**Onde:** `src/app/agendamento/novo.tsx` (grade de horários com "fora do expediente" fixa em 07:00–22:00; link "Agendar fora do expediente" só aparece em dia fechado ou folga) e `src/components/agenda/day-timeline.tsx` (a agenda só desenha as horas do expediente).
**Passos (CT-AGE-12):** dia aberto (ex.: até 19:00) > Novo agendamento > procurar 23:00, ou tocar na agenda depois do fechamento.
**Obtido (celular Android, 21/11/2026):** não há opção de agendar fora do expediente num dia aberto. No código: o link só aparece com o dia fechado ou de folga; pela agenda só dá para tocar fora do expediente se a hora aparecer na tela (ela mostra só o expediente); e mesmo com "fora do expediente" a grade vai das 07:00 às 21:30 (o atendimento tem que acabar até 22:00). Um horário 23:00–00:30 não tem como ser criado pelo app.
**Esperado:** num dia aberto também poder liberar horários fora do expediente (antes de abrir e depois de fechar), e a grade ir até perto da meia-noite, aceitando atendimento que termina no dia seguinte. A agenda e o banco já tratam o atendimento que atravessa a meia-noite (CT-AGE-12).
**Correção sugerida:** mostrar "Agendar fora do expediente" sempre (não só em dia fechado); com ele ligado, grade de 00:00 a 23:30 e `fits` sem limite de fim do dia.
**Correção:** commit 7aea7a8 (sessão principal).
**Reteste (21/11/2026, produção, conta de teste, navegador embutido):**
- Terça 24/11 (dia aberto): "Agendar fora do expediente" aparece abaixo dos horários. Ligado, a grade vai até 23:45.
- Cliente QA Teste, QA Manicure + Manicure (1h45), 23:00 → "Das 23:00 às 00:45 do dia seguinte" → "Agendamento salvo". Na agenda de terça aparece às 23:00. ✅
- Quarta 25/11, fora do expediente: 00:00, 00:15 e 00:30 indisponíveis; 00:45 livre (não encosta no atendimento da véspera). ✅
- Depois, o agendamento foi cancelado.

A agenda de quarta não mostra o pedaço 00:00–00:45: ficou registrado no BUG-016.
**Status:** fechado.

---

## BUG-016 · Baixa · Atendimento que passa da meia-noite não aparece na agenda do dia seguinte
**Onde:** `src/app/(tabs)/index.tsx`, l.63: `dayAppts` filtra só por `isSameDay(startsAt, selected)`.
**Passos (CT-AGE-12):** criar atendimento terça 23:00–00:45 (fora do expediente) > abrir a agenda de quarta.
**Obtido (21/11/2026, produção, navegador embutido):** quarta mostra "0 atendimentos" e a grade começa às 09:00. O trecho 00:00–00:45 não aparece, embora o horário esteja ocupado (o formulário de novo agendamento bloqueia 00:00–00:30).
**Esperado:** o atendimento aparecer também no começo do dia seguinte. O `day-timeline` já corta o que começa na véspera e alarga a grade para mostrar o horário.
**Correção sugerida:** filtrar os atendimentos que se sobrepõem ao dia (`startsAt < fim do dia && endsAt > início do dia`), não só os que começam nele. Conferir se o total "previsto" do dia não conta o atendimento duas vezes.
**Melhoria:** a tela do agendamento mostra "23:00 – 00:45", sem dizer "do dia seguinte".
**Correção:** commit 701e29a (sessão principal).
**Reteste (21/11/2026, produção, conta de teste, navegador embutido):**
- Criado terça 24/11 23:00–00:45 (QA Teste, fora do expediente).
- Quarta 25/11: a grade começa às 00:00 e mostra o atendimento das 00:00 às 00:45. O cabeçalho diz "1 atendimento · R$ 0,00 previsto": o valor fica só na terça. ✅
- Tela do agendamento: "23:00 – 00:45 do dia seguinte · 1h45". ✅
- Depois, o agendamento foi cancelado.

Melhoria: na quarta (folga dos dados de exemplo), o aviso "Folga · Dia inteiro sem atendimentos" continua aparecendo junto com esse atendimento.
Feita no commit 8577ac6 (sessão principal). Conferida em 21/11/2026, produção, navegador embutido:
- Quarta só com atendimentos cancelados: "Dia inteiro sem atendimentos · toque para liberar". ✅
- Com o da véspera ativo (terça 23:00–00:45): "1 atendimento mesmo assim · toque para liberar o dia". ✅
- Depois, o agendamento foi cancelado.
**Status:** fechado.

---

## BUG-017 · Alta · "Mudar status" foi parar dentro dos botões de forma de pagamento
**Onde:** `src/app/agendamento/[id].tsx` (commit 2c0257d, melhorias de UX P1), ~l.369–392. O bloco `{/* Status (controle secundário) */}`, com `<SectionLabel>Mudar status</SectionLabel>` e `STATUSES.map(...)`, ficou dentro do `<Pressable>` de cada forma de pagamento (`METHODS.map`). Está entre o `ActivityIndicator` e o `<Text>{paymentLabels[m]}</Text>`.
**Passos:** abrir um atendimento que já começou (ex.: Larissa Oliveira, hoje 09:00, confirmado) > ver a tela > tocar "Concluir e receber R$ 35,00".
**Obtido (21/11/2026, produção, navegador embutido, conta de teste):**
- Fora do pagamento, a seção "Mudar status" não aparece: não dá para voltar a Pendente/Confirmado nem marcar Concluído sem passar pelo pagamento.
- Depois de tocar "Concluir e receber", cada botão de pagamento mostra os chips Pendente/Confirmado/Concluído sobrepostos, e o nome da forma de pagamento (Pix, Crédito…) fica escondido. Tocar num chip ali pode disparar também o pagamento.
- Nenhum pagamento foi escolhido no teste.

**Esperado:** "Mudar status" como seção própria, abaixo das ações, sempre visível. Os botões de pagamento mostram só o nome da forma de pagamento.
**Correção sugerida:** fechar o `Pressable`/`Card` do pagamento antes do bloco de status e tirar "Mudar status" de dentro do `askPayment`.
**Correção:** commit 653c3af (sessão principal).
**Reteste (21/11/2026, produção, navegador embutido, conta de teste, Larissa 09:00):**
- "Mudar status" (Pendente, Confirmado, Concluído) aparece logo abaixo de "Concluir e receber R$ 35,00". ✅
- Ao tocar "Concluir e receber", o cartão "Forma de pagamento" mostra só Pix, Crédito, Débito e Dinheiro, e "Mudar status" fica abaixo dele. ✅
- A tela foi fechada sem escolher pagamento.

**Status:** fechado.

---

## Regressão das melhorias de UX P1 (commit 2c0257d) · 21/11/2026
Produção, navegador embutido, conta de teste. Fora o BUG-017 (corrigido em 653c3af e retestado), tudo ✅:
- **Detalhe do agendamento:**
  - "Concluir e receber R$ 35,00" num atendimento que já começou.
  - "Confirmar agendamento" num pedido do link pendente.
  - Futuro e não online: sem botão principal.
- **Cancelar atendimento:**
  - Num avulso (QA Teste, hoje 11:00) cancela na hora e mostra "Atendimento cancelado" com "Desfazer". "Desfazer" voltou para Pendente.
  - Numa sessão de série (30/11 16:00) pergunta "Cancelar apenas este / este e os próximos / todos da série". Fechado com "Voltar", sem cancelar.
- **Novo agendamento (aberto pela Agenda, terça 24/11):**
  - "Agendar" tocável. Vazio: "Falta: cliente, serviço". Com cliente e serviço: "Falta: horário", e a tela rola até a seção.
  - Cliente nova pelo formulário: nome "Z" → "pelo menos 2 letras"; WhatsApp "(11) 99" → "DDD + número". Cancelada sem salvar.
  - Ao salvar (QA Teste, 16:00), a Agenda abriu em 24/11. Depois o agendamento foi cancelado.
- **Clientes > Nova cliente:** "Cadastrar cliente" vazio → "Confira o cadastro · Falta: nome (pelo menos 2 letras)".
- **Agenda:** faixa "1 pedido pelo link aguardando você" com número 1 no ícone da aba. A lista "Pedidos pelo link" tem Confirmar e Recusar (não usados). Cartões com ícone de status.
- **Link público:**
  - Sem serviço → "Escolha um serviço".
  - Sem dia → "Escolha o dia".
  - Sem horário → "Escolha o horário".
  - Seus dados vazios → "Confira seus dados · Falta: nome completo, WhatsApp com DDD". Nada foi enviado.
  - Melhoria: o aviso "Escolha o horário" repete o subtítulo dos dias ("Os dias em destaque têm horários livres"); o certo seria falar dos horários.
- **Contraste AA:** coberto pelos 19 testes de `__tests__/unit/theme-test.ts`, da sessão principal.

---

## BUG-018 · Baixa · Ajustes mostra a cor do tema como código (#956675) e nenhuma paleta aparece marcada
**Onde:** `src/app/(tabs)/ajustes.tsx` l.211 (`THEME_PRESETS.find((p) => p.hex === colors.primary)`) e a seleção de paleta em `src/app/ajustes/aparencia.tsx`. Desde o contraste AA do 2c0257d, `colors.primary` é a versão escurecida da cor escolhida (#C08497 → #956675) e não bate mais com o HEX da paleta.
**Passos:** conta de teste com o tema padrão (Rosé Antigo) > Ajustes > ver "Aparência e cores" > abrir a tela.
**Obtido (21/11/2026, produção, navegador embutido):**
- Em Ajustes, "Aparência e cores" mostra "#956675" (antes mostrava "Rosé Antigo").
- Em Aparência e cores, nenhuma das paletas fica marcada.

**Esperado:** "Rosé Antigo" no detalhe e a paleta marcada.
**Correção sugerida:** comparar com a cor escolhida, guardada no perfil/tema, e não com `colors.primary` escurecida.
**Correção:** commit faab3b2 (sessão principal): o ThemeContext expõe `chosenColor`.
**Reteste (21/11/2026, produção, navegador embutido):**
- Ajustes: "Aparência e cores → Rosé Antigo". ✅
- Aparência e cores: "Rosé Antigo (#C08497)" marcado. ✅

**Status:** fechado.

---

## BUG-019 · Baixa · "Outra data": a faixa de dias não mostra o dia escolhido
**Onde:** `src/app/agendamento/novo.tsx`, faixa horizontal de datas, depois de escolher um dia em "Outra data" (414d88b; a correção de faab3b2 não resolveu na web).
**Passos:** Novo agendamento (25/11) > "Outra data" > escolher 11/12.
**Obtido (21/11/2026, produção, navegador embutido, 375 px e desktop):**
- O 11/12 fica selecionado, mas a faixa rola até o fim. Aparecem 15–18/12, e o dia escolhido fica fora da tela (scrollLeft 1561 de 1936).
- Para ver o dia marcado é preciso rolar para trás.

**Esperado:** a faixa para com o dia escolhido visível, de preferência no centro.
**Correção sugerida:** depois de a faixa crescer, rolar até a posição do dia escolhido (índice × largura do item), não até o fim (`scrollToEnd`).
**Causa (sessão principal, 21/11):** é o mesmo problema do UX-05. Ao fechar o calendário, o navegador devolve o foco ao botão "Outra data", o último item da faixa, e rola até ele. Correção em andamento: o botão sai da faixa e vai para o lado do rótulo "Data".
**Correção:** commit da0c7ff (sessão principal).
**Reteste (21/11/2026, produção, navegador embutido):**
- Novo agendamento (25/11): "Outra data" aparece ao lado do rótulo "Data", fora da faixa.
- Escolhido 10/12: fica selecionado e visível no meio da faixa (7 a 14/12 na tela). ✅

UX-15, que entrou no mesmo commit: ~2,3 s depois de a Agenda abrir, o app baixa em segundo plano o código das telas de detalhe e de novo agendamento. Ao abrir um agendamento pelo cartão, nenhum código novo é baixado e o detalhe aparece sem intervalo em branco. ✅

**Status:** fechado.

---

## Regressão do commit faab3b2 (medição de uso, BUG-018, Financeiro, Outra data) · 21/11/2026
Produção, navegador embutido, conta de teste:
- BUG-018 fechado (acima).
- Financeiro em 375 px: título "Financeiro" numa linha só; "Exportar" e "Vender pacote" na linha de baixo. ✅
- Outra data: BUG-019.
- Fluxo completo sem erro do servidor (todas as chamadas 2xx no Resource Timing):
  - novo agendamento (QA Teste, terça 24/11 16:00) → `create_appointment` 200 e `app_events` 201;
  - concluir com Pix (pede "Concluir antes do horário?") → `complete_appointment` 200 e "Receita lançada: R$ 50,00 · Pix";
  - desfazer ("Desfazer a conclusão?") → receita sai;
  - cancelar.
- O agendamento ficou cancelado.
- Eventos: `app_events` grava com 201 depois de criar o agendamento e de escolher "Outra data". O envio é silencioso, sem aviso na tela. ✅
- O console mostrou dois "400" sem endereço, num momento que não consegui repetir. Nas repetições nenhuma chamada ao banco deu 400 (as únicas falhas foram as checagens de conexão `HEAD /`, canceladas de propósito). Fica em observação. Hipótese da sessão principal: fila de eventos antiga do aparelho, de antes da migração, descartada no primeiro envio. Se aparecer de novo, anotar a URL na aba Rede.
- API (local, com a chave pública): CT-EVT-01 a 05 ✅. O CT-EVT-06 e os de regras de negócio precisam da senha da conta de teste e rodam no CI. Unitários: 112 ✅.
- SQL (rodado pelo usuário no SQL Editor, 21/11): VAL-20 = 0 tabelas sem RLS (app_events protegida); VAL-21 só as 4 do link público como "ok", nenhuma "PROBLEMA"; VAL-22 false/false nas 4 funções, incluindo `purge_old_app_events()`. ✅
- Não testado: Política de Privacidade atualizada (texto jurídico; só a data foi vista na mensagem da sessão principal).

---

## Regressão do pacote de UX P2/P3 (commit 414d88b) · 21/11/2026
Produção, navegador embutido, conta de teste. Fora o BUG-018, tudo ✅:
- **Compartilhar link:**
  - Ajustes > "Compartilhar link de agendamento" envia "Agende seu horário comigo no QA Estúdio: …/agendar/qa-estudio".
  - O compartilhamento foi interceptado no navegador; nada foi enviado.
  - Dia vazio da Agenda (01/12): "Nenhum horário marcado neste dia" + "Compartilhar meu link".
- **Novo agendamento:**
  - Na quarta 25/11 (folga): "Próximo livre: Qui, 26 de novembro às 09:00" + "Usar". "Usar" levou ao dia 26 e marcou 09:00.
  - "Outra data" abre o calendário, e o dia 10/12 ficou selecionado. Nada foi salvo.
  - Melhoria: depois de "Outra data", a faixa de dias não rola até o dia escolhido; aparecem 14–17/12 e o 10/12 fica fora da tela.
- **Financeiro:**
  - Seletor de mês (Outubro vazio, com "+ Lançar despesa"); para em novembro de 2025.
  - Hoje / Esta semana / Este mês mudam os cartões. Hoje: R$ 350,00, 6 pagos, lucro R$ 345,80 já sem R$ 4,20 de taxas.
  - Receitas com o nome da cliente ("Manicure · QA T."), "+ Despesa" e "Vender pacote".
- **Atendimento cancelado:** "Atendimento cancelado: lembretes e confirmação não se aplicam."
- **Clientes:** filtros em duas linhas ("Todas", "Para chamar de volta", "Aniversariantes de novembro").
- **Ajustes:** "Envio automático (WhatsApp) · Em breve".
- **API:** CT-SEG-11 agora inclui `remove_example_data`. Sem login: "permission denied for function" ✅.
- **Não testado:**
  - "Remover dados de exemplo": só aparece com exemplos marcados, e a conta de teste tem exemplos antigos, sem marca. Apagar dados precisa de autorização.
  - "Primeiros passos" e "Confirme o nome do estúdio": precisam de conta nova.

---

## BUG-020 · Baixa · PostHog faz chamadas de feature flags no login e depois de sair da conta
**Onde:** `src/services/telemetry.ts` (commit eab8b92). O comentário de `preloadFeatureFlags: false` diz "sem chamadas extras", e `posthog.reset()` é chamado ao sair.
**Passos:** web, tela de login > entrar com a conta de teste > ver as chamadas a `*.posthog.com` > sair da conta > usar o link público.
**Obtido (21/11/2026, produção, navegador embutido, registrador de `fetch`):**
- Ao entrar: `GET us-assets.i.posthog.com/array/<chave>/config` e 2× `POST us.i.posthog.com/flags/?v=2`, com `distinct_id` = UUID da conta, plano e dados do aparelho (sem e-mail ou nome).
- Depois de sair: 1× `POST /flags/?v=2` com um `distinct_id` anônimo novo (o `reset()` recarrega as flags). Nenhum evento (`/batch`) foi enviado depois de sair. ✅

**Esperado:** o app não usa feature flags, então nenhuma chamada a `/flags`, e nada ao PostHog depois de sair. Cada chamada leva o IP do aparelho ao PostHog, embora `$geoip_disable` esteja ligado nos eventos.
**Correção sugerida:** desligar o carregamento de flags (ex.: opção de não buscar flags ou `disableRemoteConfig`, conforme a versão do posthog-react-native) e, ao sair, usar `optOut()` ou descartar a instância em vez de só `reset()`.
**Correção (sessão Logs & Analytics, 21/11, local, ainda sem commit nem deploy):** `disableRemoteFeatureFlags: true` em `telemetry.ts`. Sem `/flags` no login, no `identify` e no `reset()`.
O `GET /array/<chave>/config` (1× por abertura, sem UUID) continua: o posthog-react-native 4.87.1 não deixa desligar (`disableRemoteConfig` não faz nada). Esse ponto fica como **limitação do fornecedor**, aceita.
**Reteste pendente:** depois do deploy, conferir login, uso e saída da conta: nenhum `/flags`, só `/config` na abertura e `/batch` com login.
**Correção:** commit ee6a7de (sessão Logs & Analytics).
**Reteste (21/11/2026, produção web, navegador embutido, registrador de `fetch` instalado antes do login):**
- Entrar: `GET /array/<chave>/config` (1×) + `POST /batch/` com `$identify` (`distinct_id` = UUID da conta; `$set` só com `platform` e `app_version`; `$geoip_disable: true`).
- Usar: Novo agendamento > Agendar vazio → `/batch/` com `appointment_form_opened` e `appointment_save_blocked`.
- Sair ("Sair da conta?") e usar o link público até a etapa de data: nenhuma chamada ao PostHog.
- Total: 0 chamadas a `/flags`. ✅
- O `/config` na abertura continua, aceito como limitação do fornecedor.

Política, seção 6: retenção no banco (até 13 meses), no PostHog (até 12 meses, apagado junto com a conta) e no Sentry (até 90 dias). ✅
Não testado: exclusão da pessoa no PostHog ao apagar a conta. Depende de o usuário cadastrar `POSTHOG_PERSONAL_API_KEY`/`POSTHOG_PROJECT_ID` e publicar a `delete-account`, e de apagar uma conta descartável.

**Status:** fechado.

---

## Regressão da telemetria Sentry + PostHog (commits eab8b92 e 8636033) · 21/11/2026
Produção web, navegador embutido, conta de teste. Registrador de `fetch`/XHR/sendBeacon instalado antes do login; corpo do `/batch` descompactado (gzip). Fora o BUG-020, tudo ✅:
- **Sem login:** a tela de login e o link público (`/agendar/qa-estudio`, até a etapa de data) não fazem nenhuma chamada a PostHog ou Sentry. Só `public_studio`, `get_public_busy_slots` e `log_public_event`.
- **Com login:** `identify` com `distinct_id` = UUID da conta e `$set` só com `platform`, `app_version` e `plan`.
- **Evento `appointment_save_blocked`** (Agendar com o formulário vazio): `origin: agenda`, `missing: cliente-servicos`, `$geoip_disable: true`, `$is_identified: true`, `$recording_status: disabled`. Sem e-mail, nome, telefone, CPF ou texto digitado.
- **Ao sair** ("Sair da conta?" confirmado): nenhum `/batch` depois, mesmo usando a tela de login e o link público. Só a chamada de flags do BUG-020.
- **Console:** só o 400 de `auth/v1/token?grant_type=refresh_token` (sessão salva expirada ao reabrir o navegador). Ela é a causa provável dos dois "400 sem endereço" anotados na regressão do faab3b2. Nenhum erro novo da telemetria.
- **Política de Privacidade** (`/privacidade`, "Última atualização: 21 de novembro de 2026"): seções 2 a 5 citam Sentry e PostHog e dizem que o link público não vai ao PostHog, como observado. O e-mail de contato continua o do BUG-001.
- **Unitários:** 86 ✅, incluindo `telemetry-scrub-test.ts`.
- **Não testado:** envio real de erro ao Sentry (provocar um erro em produção) e celular (precisa de build nova com os pacotes nativos).

---

## BUG-021 · Média · Ao excluir a conta, a pessoa não é apagada no PostHog (busca devolve 401)
**Onde:** `supabase/functions/delete-account/index.ts`, `deletePostHogPerson` (commit ee6a7de), e os segredos `POSTHOG_PERSONAL_API_KEY` / `POSTHOG_PROJECT_ID` da função.
**Passos (21/11/2026, produção web, navegador embutido):**
1. Conta descartável criada pelo usuário (estúdio "test").
2. O app mandou ao PostHog `$identify`, `$set`, `appointment_form_opened` e `appointment_form_abandoned` com `distinct_id` 3f679d6c-c5d4-4483-89d8-fe71e475c738.
3. Em Persons, a busca por esse id achou a pessoa 366fb283-7075-5806-9141-e9540be460e3.
4. Ajustes > Dados do estúdio > Excluir minha conta > EXCLUIR > "Excluir conta para sempre".

**Obtido:**
- A conta foi excluída (`delete-account` 200, "Sua conta foi excluída", volta ao login). ✅
- O log da função diz: `delete-account: falha ao apagar no PostHog 3f679d6c-… Error: busca 401`. A pessoa e os eventos continuam no PostHog.

**Esperado:** pessoa e eventos apagados no PostHog, como diz a Política (seção 6: "Ao excluir a conta, o cadastro da conta no PostHog e os eventos ligados a ela são apagados automaticamente").
**Causa provável:** 401 é autenticação, antes de qualquer escopo (escopo faltando daria 403). Opções:
- o segredo não é uma chave pessoal `phx_…` (por exemplo, a chave de projeto `phc_…` do app);
- a chave foi colada com espaço ou aspas;
- a chave foi revogada;
- a chave é de outra região (o app usa US; o host padrão da função é `https://us.posthog.com`).

**Correção sugerida:** criar uma Personal API key (`phx_…`) com `person:read` e `person:write` no projeto certo, regravar com `supabase secrets set` e repetir o teste com outra conta descartável.
**Pendência do usuário:** apagar à mão no PostHog a pessoa 366fb283-… (Persons > lixeira, marcando também os eventos). A conta já não existe, então a função não vai rodar de novo para ela.
**Correção (usuário, 21/11):** nova Personal API key `phx_` com acesso só ao "Default project" e escopo Person = Write, gravada com `supabase secrets set`. A pessoa 366fb283-… foi apagada à mão no PostHog.
**Reteste (21/11/2026, produção web, navegador embutido):**
- Nova conta descartável (estúdio "Teste"), `distinct_id` 127563ac-2c34-42f2-9249-150caffe4b3b.
- O app mandou `$identify`, `$set`, `appointment_form_opened` e `appointment_form_abandoned`.
- O usuário achou a pessoa em Persons.
- Ajustes > Dados do estúdio > Excluir minha conta > EXCLUIR → `delete-account` 200 e volta ao login.
- O usuário recarregou Persons: a pessoa sumiu. ✅
- SQL depois das duas exclusões (22/11, pelo usuário): VAL-17 (dados sem perfil) = 0 e VAL-18 (perfil sem login) = 0. ✅
- Os eventos o PostHog apaga em segundo plano.

**Status:** fechado.

---

## BUG-022 · Baixa · Token de acesso inválido mostra erro técnico em inglês ("No suitable key or wrong key type")
**Onde:** `src/lib/supabase.ts`, `friendlyError`. Os erros de JWT do PostgREST (`PGRST301` inválido, `PGRST303` expirado) não estão no `switch` e caem no `return error.message`, em inglês.
**Passos (22/11/2026, produção web, navegador embutido, conta de teste):**
1. Logada, alterar só a assinatura do `access_token` guardado (`sb-…-auth-token`), mantendo o refresh token.
2. Recarregar a página.

**Obtido:**
- Todas as leituras e gravações do carregamento dão 401.
- O app mantém a tela com os dados guardados (certo) e mostra o aviso "Erro ao carregar dados · No suitable key or wrong key type".
- Não pede para entrar de novo nem tenta renovar a sessão.

**Esperado:** texto em português, por exemplo "Sua sessão expirou. Entre de novo.", e, de preferência, renovar a sessão (`refreshSession`) ou levar ao login.
**Correção sugerida:** tratar `PGRST301`/`PGRST302`/`PGRST303` em `friendlyError` como sessão expirada; no `store_reload`, com esses códigos, tentar `supabase.auth.refreshSession()` antes de avisar.
**Observação:** na prática acontece com token adulterado ou chave do projeto trocada (rotação de JWT). Um token só vencido é renovado pelo cliente antes da chamada.
**Reteste (22/11/2026, b8ce8ec, produção web, mesmo passo a passo):**
- Sessão renovável (login novo, 13:42): ✅ as leituras dão 401, o app chama `refreshSession` (200), busca tudo de novo (todas 200) e mostra a agenda sem aviso; nenhum erro vai ao Sentry.
- Sessão que não renova (refresh token já recusado pelo servidor, `refresh_token_not_found`, 13:39–13:41): ✅ uma única tentativa de renovar (400) e o aviso "Erro ao carregar dados · Sua sessão expirou. Entre de novo."; os dados guardados continuam na tela.
- Observação: o refresh token da sessão aberta às ~13:31 já estava invalidado no servidor às 13:39, sem saída de conta pelo app. Causa não identificada (pode ser login em outro lugar); não se repetiu com a sessão nova.
**Status:** fechado.

---

## CT-TEL-07 · Erro real chegando ao Sentry (web) · 22/11/2026
- Mesmo teste do BUG-022: o carregamento falhou com 401 e o app chamou `captureError(…, { where: "store_reload", code })`.
- O navegador enviou um envelope a `https://o…ingest.de.sentry.io/api/…/envelope/` (região UE), com resposta 200. ✅
- O token original foi devolvido e a página recarregada: carregamento normal, sem nenhum 401. A sessão continuou válida.
- **Conferido pelo usuário no Sentry (Issues, evento 988c0e79):**
  - título "Erro PGRST301 · No suitable key or wrong key type", nível error, `handled: yes`;
  - tags `where: store_reload`, `plan: pro`, `platform: web`, `environment: production`, `release: 1.0.0`;
  - usuário só com o id 05ee8f63-…; dado extra só `code: PGRST301`;
  - breadcrumbs com as chamadas 401 ao Supabase (URLs com o id da conta, sem dados de clientes);
  - sem e-mail, nome ou telefone. ✅
- **Achados no evento:**
  - BUG-023: localização pelo IP (Ubatuba).
  - BUG-024: span_id estragado pelo filtro.
  - O stack trace está minificado (`__common-….js`): sem source maps da web. O 8636033 cuida só das builds nativas.
- Mobile: não testado (precisa de build com o Sentry nativo).

---

## BUG-023 · Baixa · Sentry guarda a localização pelo IP ("Ubatuba, Brazil")
**Onde:** configurações do projeto no Sentry (não é código). `sendDefaultPii: false` não impede o Sentry de calcular a localização pelo IP de quem envia.
**Obtido (22/11/2026, evento 988c0e79):** Contexts > User > Geography = "Ubatuba, Brazil".
**Esperado:** nem IP nem localização. A Política (seção 2) descreve o que vai ao Sentry e não cita localização; com o PostHog, o IP já é descartado (CT-TEL-05).
**Correção sugerida:** no Sentry, Settings > Security & Privacy (da organização ou do projeto), ligar "Prevent Storing of IP Addresses". Depois, conferir num evento novo que Geography some.
**Tentativa 1 (22/11, usuário):** ligado "Prevent Storing of IP Addresses" (organização > Security & Privacy > Data Scrubbing).
**Reteste (22/11/2026, ~10:05):** erro controlado de novo; evento novo no issue "Erro PGRST301" (Trace ID 87a782…). Contexts > User continua com "Geography: Ubatuba, Brazil (BR)". ❌
A opção impede guardar o IP, mas a localização é calculada antes, a partir do IP da conexão, e fica no evento.
**Próximos passos sugeridos:**
1. No código (sessão Logs & Analytics): `Sentry.setUser({ id, ip_address: null })`. Em eventos `javascript`, o Sentry só deduz o IP da conexão quando `ip_address` não vem no evento. Com null, ele não deduz, e sem IP não há localização.
2. Ou no Sentry: regra em Advanced Data Scrubbing para remover `$user.geo`, como reforço.

Depois, repetir o erro controlado e conferir que Geography some.
**Tentativa 2:** commit 2a52e73 (sessão Logs & Analytics), `user.ip_address = null` no scrubEvent e no setUser.
**Reteste (22/11/2026, ~10:15, evento fac14e87, JSON bruto enviado pelo usuário):**
- `sdk.settings.infer_ip = "never"`: a correção do app chegou ✅.
- O `user` veio sem `ip_address` ✅.
- Mesmo assim: `"user": {"id": "05ee8f63-…", "geo": {"country_code": "BR", "city": "Ubatuba", "subdivision": "São Paulo", "region": "Brazil"}}`. ❌

Conclusão: o próprio Sentry calcula a localização no servidor a partir do IP da conexão, mesmo com `infer_ip: never` e "Prevent Storing of IP Addresses". O IP não é guardado, mas a cidade fica. O app não tem mais o que fazer.
**Próximo passo (painel do Sentry, usuário):** Project Settings > Security & Privacy > Advanced Data Scrubbing > Add Rule: Method **Remove**, Data Type **Anything**, Source **`$user.geo.**`**. Depois, repetir o erro controlado.
Se o Sentry não remover a geo nem assim: aceitar e citar na Política (seção 2) que o Sentry registra a cidade aproximada a partir da conexão, sem guardar o IP.
**Correção 3 (22/11, usuário, painel do Sentry):** regra em Project Settings > Security & Privacy > Advanced Data Scrubbing: dataset "Errors, Transactions, Attachments", Method Remove, Data Type Anything, Source `$user.geo.**`.
**Reteste (22/11/2026, ~10:21):** erro controlado de novo (envelope 200; token devolvido, app normal). O usuário conferiu o evento novo: `user` sem `geo`, só o id. ✅
As três camadas ficam: no app, `infer_ip: never` e `ip_address: null` (2a52e73); no Sentry, "Prevent Storing of IP Addresses" e a regra que remove `$user.geo`.
**Status:** fechado.

---

## BUG-024 · Baixa · O filtro de dados estraga o id do trace no Sentry ("Processing Error")
**Onde:** `src/lib/telemetry-scrub.ts`, l.116–125 e l.33. `scrubEvent` passa `scrubValue` em todos os `event.contexts`, inclusive `contexts.trace` (span_id e trace_id em hexadecimal), e a regra de números longos troca trechos com 8 ou mais dígitos por "[numero]".
**Obtido (22/11/2026, evento 988c0e79):** "Event Processing Errors: Discarded invalid value · contexts.trace.span_id · 979ed[numero]d · not a valid span id". O erro fica sem ligação com o trace de desempenho.
**Esperado:** ids técnicos (trace_id, span_id, parent_span_id, event_id) passam sem filtro.
**Correção sugerida:** pular `contexts.trace` (ou as chaves `*_id` em hexadecimal) no `scrubValue` e incluir um teste em `__tests__/unit/telemetry-scrub-test.ts` com um span_id como "979ed12345678d".
**Correção:** commit 5b8d380 (sessão Logs & Analytics). Chaves terminadas em "id" passam sem filtro quando o valor é hexadecimal de 16 a 32 caracteres ou UUID. Teste novo; 87 unitários ✅.
**Reteste (22/11/2026, produção web):**
- Mesmo erro controlado (assinatura do access_token alterada, recarga, token devolvido) às 09:47. Envelope ao Sentry com status 200.
- No Sentry, evento d82f8829 (2º do issue "Erro PGRST301"): sem o aviso "Processing Error" ao lado do ID; Trace ID completo (`48abb677…452b0`), sem "[numero]"; usuário só com o UUID. ✅
- No celular, a correção só chega na próxima build.

Resto (22/11, evento fac14e87): nos breadcrumbs, a chave `__span` (não termina em "id") ainda leva "[numero]" em alguns valores (ex.: `8a58a[numero]ea`, `bf98a[numero]`). Não gera "Processing Error": é só referência do breadcrumb. Melhoria: incluir `__span` nas chaves de id. Ver também: `js_no_source`, sem source maps da web.

Reteste do resto (22/11, af4d41c, evento das 13:33, erro controlado): ✅ nenhum "[numero]" no JSON do evento; os `__span` vêm inteiros. Source maps da web (5e7baab): ainda não estão no ar (produção serve o build das 10:24, gerado sem mapas); retestar o stack trace com `src/…` no próximo deploy feito com `npm run export:web`.

Source maps da web retestados (22/11, deploy b8ce8ec via `npm run export:web`, evento das 13:41): ✅ o stack trace mostra o código original (`src/services/telemetry.ts:81` em `toError`, `src/data/store.tsx:690` em `reload`, a linha do `captureError` de `store_reload`). O `.js.map` não é servido (a URL cai no fallback da SPA e devolve a página inicial).
**Status:** fechado.

---

## BUG-025 · Crítica · Web abre em tela branca para quem já tinha pacotes no cache local
**Onde:** web de produção, commits c8c3665 + 0d2c3ac (pacote com vários serviços). Também deve afetar o celular quando receber essa versão (o cache fica no AsyncStorage).
**Passos:**
1. Ter usado o app antes da atualização, com pelo menos um pacote vendido (o cache `agenda-beleza:cache:v1:<id>` fica salvo).
2. Abrir a versão nova logado.

**Esperado:** a agenda abre normalmente.
**Obtido:** tela branca, sem recuperar mesmo depois que os dados chegam do servidor. Console: `TypeError: Cannot read properties of undefined (reading 'includes')` em `packageCovered` → `amountDue`, chamado na soma do "previsto" da Agenda.
**Causa:** os pacotes do cache estão no formato antigo (`serviceId`, sem `serviceIds`). O conversor do store só trata o que vem do servidor, então `pkg.serviceIds` fica indefinido e o app quebra ao desenhar a Agenda.
**Contorno usado no teste:** apagar a chave do cache no navegador e recarregar (a agenda volta e o cache é regravado no formato novo).
**Correção sugerida:** normalizar os pacotes ao ler o cache (`serviceIds ?? [serviceId]`) ou trocar a chave para `cache:v2`; e proteger `coversPackage`, `packageCovered` e `packageServicesLabel` com `pkg.serviceIds ?? []`.
**Correção (24/11, commit 076c182):** pacotes do cache no formato antigo viram `serviceIds` ao ler; `coversPackage`, `packageCovered`, `packageServicesLabel` e o recibo toleram `serviceIds` ausente (CT-PAC-16).
**Reteste em produção (24/11, build `__common-986fd9a6…`):** cache local regravado com os 2 pacotes no formato antigo (`serviceId`, sem `serviceIds`), recarregando cada tela do zero:
- Agenda abre; "4 atendimentos · R$ 145,00 previsto", igual ao valor antes do teste (as 2 sessões de hoje pagas pelo pacote não entram no previsto). ✅
- Ficha da cliente mostra "Pacote 4x Manicure · Ativo · 2 de 4 sessões usadas · Manicure". ✅
- Recibo da sessão das 11:00 mostra "Descontado do pacote · Pacote 4x Manicure · Restam 3 de 4 sessões". ✅
- Depois de carregar, o cache é regravado já com `serviceIds`. Nenhum erro no console da build nova; Supabase 200/201/204. ✅
**Status:** fechado.

---

## BUG-026 · Média · Pacote com serviço excluído fica com as sessões presas
**Onde:** Ajustes › Serviços e preços (excluir) + Novo agendamento (`src/app/agendamento/novo.tsx`, `usablePackages` em `src/lib/packages.ts`)
**Passos:**
1. Vender um pacote de 4 sessões de um serviço (ex.: "QA excluir 2") para uma cliente.
2. Excluir esse serviço em Ajustes › Serviços e preços (o app confirma "Agendamentos, pacotes e o financeiro que já usaram este serviço continuam guardados").
3. Abrir Novo agendamento para a cliente.

**Esperado:** a cliente continua podendo usar as sessões que já pagou (ou o app avisa, antes de excluir, que há pacote ativo com sessões a usar).
**Obtido:** o pacote continua na ficha como "Ativo · 0 de 4 sessões usadas · 4 para agendar", mas o serviço excluído não aparece na lista de serviços do novo agendamento, e a opção de usar o pacote só aparece quando os serviços do pacote estão escolhidos (`usablePackages` → `coversPackage`). Resultado: as 4 sessões pagas não podem mais ser agendadas, e não há como desfazer a exclusão. O mesmo já acontecia ao **desativar** o serviço, mas aí dava para reativar.
**Correção sugerida:** no novo agendamento, mostrar também os serviços excluídos/desativados que fazem parte de um pacote ativo da cliente com créditos; ou, ao excluir, avisar "X pacotes ativos ainda têm sessões deste serviço" e só deixar excluir depois de concluídos/vencidos.
**Correção (29/11/2026, commit 561b438):** o novo agendamento passa a mostrar, para a cliente, os serviços dos pacotes dela que ainda têm sessões (mesmo desativados ou excluídos).
**Reteste em produção (29/11/2026):** com o serviço excluído e com um serviço desativado, a cliente do pacote vê o serviço, o app oferece "Usar crédito do pacote" e o agendamento é salvo; outra cliente não vê; sem sessões sobrando o serviço some. Detalhes na seção do reteste de 561b438.
**Status:** fechado.

---

## BUG-027 · Média · E-mail de redefinição de senha cai no lixo eletrônico (Outlook)
**Onde:** e-mails de autenticação do Supabase enviados pelo Resend (remetente `nao-responda@avisos.bellaflow.dev.br`), modelos em `docs/supabase/emails/`
**Passos:**
1. Em https://bellaflow.expo.app/login, "Esqueci minha senha" com o e-mail da conta de teste (conta Outlook).
2. Abrir a caixa de entrada.

**Esperado:** o e-mail "Bellaflow: crie uma nova senha" chega na caixa de entrada.
**Obtido:** chegou na pasta **Lixo Eletrônico** ("Esta mensagem foi identificada como lixo eletrônico"). O conteúdo está certo (ver seção do teste de 04/12).
**Causas prováveis (DNS público consultado em 04/12/2026):**
- **Sem DMARC:** não há registro TXT em `_dmarc.bellaflow.dev.br` nem em `_dmarc.avisos.bellaflow.dev.br`. Outlook e Gmail pesam bastante a falta de DMARC.
- SPF existe no subdomínio de retorno (`send.avisos.bellaflow.dev.br` → `v=spf1 … ~all`, do Resend) e a chave DKIM `resend._domainkey.avisos.bellaflow.dev.br` está publicada; o resultado de SPF/DKIM no cabeçalho da mensagem ainda não foi conferido.
- O link do botão aponta para `…supabase.co/auth/v1/verify?…`, domínio diferente do remetente, e o domínio é novo (sem reputação de envio).

**Correção sugerida:**
1. Publicar DMARC no registro.br, começando brando: `_dmarc.bellaflow.dev.br` TXT `v=DMARC1; p=none; rua=mailto:<um e-mail que receba os relatórios>` (depois de alguns dias sem falhas, passar para `p=quarantine`).
2. Opcional: no modelo, usar um link do próprio site (`{{ .SiteURL }}/redefinir-senha?token_hash={{ .TokenHash }}&type=recovery`, com o app chamando `verifyOtp`) em vez do `{{ .ConfirmationURL }}` do supabase.co.
3. Conferir no Outlook ("Exibir código-fonte da mensagem" › `Authentication-Results`) se SPF, DKIM e DMARC dão `pass`, e marcar "Não é lixo eletrônico" nas primeiras mensagens.

**Correção (04/12/2026):** DMARC publicado no registro.br em `_dmarc.bellaflow.dev.br` (`v=DMARC1; p=none; rua=…`), que vale também para o subdomínio de envio `avisos.bellaflow.dev.br`. Conferido nos servidores do domínio (e/f.sec.dns.br, serial 2026339000) e nos resolvedores públicos 8.8.8.8 e 1.1.1.1.
**Reteste (04/12/2026, pelo usuário):** novo pedido de "Esqueci minha senha" chegou na **caixa de entrada** do Outlook. Ressalvas: os cabeçalhos (`Authentication-Results`) não foram conferidos, e o Outlook pode ter considerado o "Não é lixo eletrônico" marcado antes; vale repetir com um Gmail e, depois de alguns dias sem falhas nos relatórios, subir o DMARC para `p=quarantine`.
**Status:** fechado.

---

## BUG-028 · Média · Comprovante mostra o valor do atendimento, não o valor recebido
**Onde:** `/agendamento/recibo` e o texto do comprovante no WhatsApp (`src/app/agendamento/recibo.tsx`); o detalhe do atendimento também
**Passos:**
1. Concluir um atendimento de R$ 50,00 com "Valor recebido" diferente (ex.: R$ 40,00, R$ 60,00 ou R$ 0).
2. Abrir o comprovante.

**Esperado:** "Total pago" com o valor que entrou no Financeiro (R$ 40,00 / R$ 60,00), e para R$ 0 algo coerente (sem "Total pago R$ 50,00").
**Obtido:** os três comprovantes mostram "Total pago R$ 50,00" (o de R$ 0 com "Forma de pagamento —"), enquanto o Financeiro tem R$ 40,00, R$ 60,00 e nada. O detalhe do atendimento também continua "Total R$ 50,00".
**Causa:** o comprovante usa `amountDue(appt, packages)` (valor devido do atendimento); o valor recebido fica só na transação (`income.amount`, que o comprovante já busca para a forma de pagamento).
**Correção sugerida:** no comprovante concluído, usar `income?.amount ?? due` em "Total pago" (e mostrar a diferença como "Desconto"/"Acréscimo" se quiser); com R$ 0, mostrar "Sem cobrança" em vez de "Total pago". No detalhe, mostrar "Recebido R$ X" quando for diferente do total.
**Correção (10/12/2026, commit f371b34):** o comprovante e o texto do WhatsApp usam o valor recebido; R$ 0 aparece como "Sem cobrança"; o detalhe mostra "Recebido" quando difere do total e a linha de desconto/acréscimo do valor combinado.
**Reteste em produção (10/12/2026):** R$ 60, R$ 0, valor exato, valor combinado e sessão de pacote conferidos no detalhe, no comprovante e no texto do WhatsApp. Detalhes na seção do reteste de f371b34.
**Status:** fechado.

---

## BUG-029 · Média · Editar "Pago na venda" muda o preço do pacote em vez do que falta
**Onde:** tela do pacote (`/pacote/editar`), seção "Pago na venda", em pacote vendido com "Pagou uma parte"
**Passos:**
1. Vender um pacote de R$ 200,00 com "Pagou uma parte": R$ 50,00 no Pix e o resto (R$ 150,00) em 2 parcelas de R$ 75,00.
2. Abrir o pacote e mudar o "Valor pago" (pago na venda) para R$ 60,00. Salvar.

**Esperado:** o preço do pacote continua R$ 200,00 e o que falta cai para R$ 140,00 (corrigindo as parcelas), já que só mudou quanto ela pagou na hora; ou, se a intenção for outra, o app avisar que o preço vai mudar.
**Obtido:** "Pacote atualizado"; a receita da venda vira R$ 60,00, mas o "Preço do pacote" passa a R$ 210,00 e o "Falta" continua R$ 116,68 (as parcelas não mudam). O cartão na ficha mostra "QA Manicure · R$ 210,00". Ou seja, a cliente passa a ter comprado um pacote de R$ 210 sem ninguém ter mudado o preço.
**Correção sugerida:** ao mudar o pago na venda, manter o preço e recalcular as parcelas em aberto (ou pedir para escolher: "ajustar parcelas" × "mudar o preço").
**Status:** fechado · conferido em produção (commit 5e418db, 12/12/2026).

---

## BUG-030 · Média · "Registrar pagamento" vem com o total e o que se digita é somado no fim do valor
**Onde:** ficha da cliente > Saldo > "+ Registrar pagamento" (campo "Valor do pagamento")
**Passos:**
1. Cliente devendo R$ 230,00. Tocar em "+ Registrar pagamento".
2. Tocar no campo de valor (já vem "R$ 230,00") e digitar 5000 (querendo R$ 50,00). Escolher Pix e "Registrar".

**Esperado:** o valor digitado substitui o sugerido, ou um valor muito maior que a dívida pede confirmação.
**Obtido:** o campo vira "R$ 2.300.050,00" e o pagamento é registrado sem aviso: receita de R$ 2,3 milhões no Financeiro e "R$ 2.299.820,00 de crédito" na ficha. (Apagado em seguida pela própria ficha; conferido no banco que não sobrou nada.)
**Correção sugerida:** selecionar o valor inteiro ao focar o campo (ou começar vazio, com o total como dica/atalho) e pedir confirmação quando o pagamento passar muito do que ela deve.
**Status:** fechado · conferido em produção (commit 5fac0f2, 12/12/2026).

---

## BUG-031 · Baixa · Profissional que "Não faz este serviço" pode ser escolhida e o agendamento é salvo sem aviso
**Onde:** Novo agendamento (e Editar agendamento), seção "Profissional" · plano Empresarial (commit 725817a)
**Passos:**
1. Em Ajustes > Equipe, cadastrar uma profissional só com o serviço Manicure.
2. Em Novo agendamento, escolher essa profissional e marcar Manicure + Pedicure.

**Esperado:** a profissional que não faz o serviço não pode ser escolhida, ou ao agendar o app avisa e pede confirmação ("QA Bia não faz Pedicure. Agendar mesmo assim?").
**Obtido:** o chip dela mostra "Não faz este serviço", mas continua selecionado; "Agendar" fica liberado e o atendimento é gravado com ela (Manicure + Pedicure, conferido no banco). O banco também não confere os serviços da profissional.
**Correção sugerida:** ao marcar um serviço que ela não faz, desmarcar a profissional (voltar para "você") ou pedir confirmação ao agendar. Se for de propósito deixar livre, fechar como "não é bug".
**Status:** fechado · conferido em produção (commit 2cea276, 13/12/2026).

---

## BUG-032 · Baixa · Botões rápidos da tela Hoje não mostram a dica ao passar o mouse
**Onde:** Computador, tela Hoje, ações de cada atendimento (WhatsApp, Concluir e receber, Detalhes) e botões das listas de aniversariantes e de chamar de volta (commit 70afd84)
**Passos:**
1. Em 1440 px, abrir Hoje com algum atendimento do dia.
2. Passar o mouse sobre o ícone de WhatsApp, Concluir e receber ou Detalhes.

**Esperado:** aparece a dica do navegador com o nome da ação.
**Obtido:** nenhuma dica. O `QuickAction` passa `title` ao `Pressable`, mas o react-native-web não repassa esse atributo: nenhum elemento da página tem `title` (conferido no DOM; o botão só tem `aria-label`, `role`, `tabindex`, `class` e `type`). Como os botões são só ícones, sem a dica não dá para saber o que cada um faz.
**Correção sugerida:** usar uma dica própria no hover, ou pôr o `title` num elemento DOM que o react-native-web repasse (por exemplo via `ref` + `setAttribute('title', …)` no web).
**Status:** fechado · conferido em produção (commit df8c3e4, 14/12/2026).

---

## BUG-033 · Média · Valores dos cartões da tela Hoje aparecem cortados entre 1024 e ~1200 px
**Onde:** Computador, tela Hoje, cartões "Previsto hoje" e "Recebido hoje" (commit df8c3e4)
**Passos:**
1. Ter pelo menos um atendimento hoje de R$ 35,00.
2. Abrir Hoje com a janela em 1024 px de largura.

**Esperado:** o valor aparece inteiro ("R$ 35,00").
**Obtido:** aparece "R$ 35…". Com o ícone agora ao lado do número, sobram 88 px para o valor em 1024 px ("R$ 35,00" precisa de 98 px a 24 px de fonte); em 1152 px sobram 124 px, então valores de 4 dígitos ("R$ 1.234,00") também cortam. Em 1279 px sobram 156 px. Como o valor é dinheiro, o corte esconde justamente a informação do cartão.
**Correção sugerida:** abaixo de 1280 px, diminuir a fonte do valor (por exemplo 20 px), ou voltar o ícone para a linha do rótulo, deixando o valor com a largura toda.
**Status:** fechado · conferido em produção (commit 12ada6d, 14/12/2026).

---

## BUG-034 · Média · "Horários livres" do resumo do dia ignoram o deslocamento do atendimento em domicílio
**Onde:** Computador, Agenda > Dia, painel "Resumo do dia" (chips e "Copiar horários livres") (commit 36851ab)
**Passos:**
1. Estúdio só em domicílio, com deslocamento de 30 min.
2. Ter um atendimento Manicure (45 min) às 09:00 e um Nail art (10 min) às 16:00.
3. Abrir o dia na Agenda (visão Dia, 1440 px) e ver os horários livres.

**Esperado:** o horário livre começa quando termina o deslocamento (10:15 e 16:40), como na linha do dia, que mostra o bloco "Deslocamento · 30 min".
**Obtido:** os chips mostram "09:45–10:30" e "16:10–18:00", e o texto copiado para a cliente traz esses horários. Ao tentar agendar às 09:50, 14:50 ou 16:15 (dentro desses intervalos), o banco recusa por choque de horário (`appointments_no_overlap_professional`). A cliente pode pedir um horário que o app não aceita. `freeRanges` (src/lib/hours.ts) usa o fim do atendimento (`endsAt`) em vez do fim do deslocamento (`busyUntil`).
**Correção sugerida:** em `freeRanges`, usar `busyUntil ?? endsAt` como fim do período ocupado. Se possível, descontar também o deslocamento do novo atendimento no fim de cada intervalo, ou avisar no texto copiado que os horários incluem o deslocamento.
**Status:** fechado · conferido em produção (commit 2d64e78, 14/12/2026).

---

## BUG-035 · Baixa · Com equipe e "Todas", a pausa da visão Dia fica sem listras
**Onde:** Computador, Agenda > Dia, estúdio com profissionais e filtro "Todas" (colunas por profissional) (commit 36851ab)
**Passos:**
1. Ter pelo menos uma profissional ativa.
2. Abrir a Agenda > Dia a 1440 px com "Todas" escolhido.

**Esperado:** a pausa com listras diagonais suaves e o rótulo "Pausa" mais escuro, como no resto do computador.
**Obtido:** as colunas por profissional mostram a pausa lisa, sem `background-image`, e o rótulo continua claro (`rgba(87, 83, 78, 0.7)`). Ao filtrar uma pessoa (linha do dia única), as listras e o rótulo escuro (`rgb(87, 83, 78)`) aparecem. O `hatchBreaks` só é passado ao `DayTimeline`, e não à grade de colunas por profissional (src/app/(tabs)/index.tsx).
**Correção sugerida:** passar `hatchBreaks={desktop}` também à grade de colunas por profissional e aplicar o mesmo estilo nela.
**Status:** fechado · conferido em produção (commit 2d64e78, 14/12/2026).

---

## BUG-036 · Baixa · No gráfico do Financeiro, clicar com o mouse fecha a caixinha em vez de fixá-la
**Onde:** Computador, Financeiro, gráfico "Movimento por dia" (commit 9b0aeaa)
**Passos:**
1. Passar o mouse sobre um dia do gráfico: a caixinha aparece.
2. Clicar nesse dia.

**Esperado:** o clique fixa a caixinha, e um segundo clique a fecha.
**Obtido:** o primeiro clique já fecha a caixinha. O mouse em cima já marca o dia (`onHoverIn` → `setHover(i)`), e o clique alterna (`setHover(h => h === i ? null : i)`), então volta para nenhum. Com o mouse, não há como fixar; só no toque, que não tem "passar por cima", o clique fixa.
**Correção sugerida:** guardar o dia fixado num estado separado (`pinned`), que o clique alterna; a caixinha mostra `pinned ?? hover`, e o `onHoverOut` não apaga o fixado.
**Status:** fechado · conferido em produção (commit 7b78d9e, 14/12/2026).

---

## BUG-037 · Baixa · Busca das transações não acha a cliente pelo nome completo
**Onde:** Computador, Financeiro, busca "Buscar cliente ou descrição" da tabela (commit 9b0aeaa)
**Passos:**
1. Ter uma receita ligada ao atendimento de uma cliente com nome e sobrenome (ex.: "Larissa Oliveira").
2. Buscar "Oliveira" (ou o nome completo).

**Esperado:** a transação dessa cliente aparece.
**Obtido:** "Nada encontrado com essa busca". A busca usa o mesmo texto curto da coluna Cliente ("Larissa O."), então só o primeiro nome ou a inicial acham. No teste, "Fin Fone" não achou nada e "qa f" achou.
**Correção sugerida:** buscar pelo nome completo da cliente (passar à tabela uma função que devolve o nome inteiro para a busca, mantendo o curto só na coluna).
**Status:** fechado · conferido em produção (commit 7b78d9e, 14/12/2026).

---

## BUG-038 · Média · Clientes a 1024 px: com a ficha aberta, o título quebra e a busca e os filtros ficam espremidos
**Onde:** Computador, Clientes, janela de 1024 px (commit 9b0aeaa)
**Passos:**
1. Abrir Clientes a 1024 px.
2. Clicar em "Ver ficha" numa linha.

**Esperado:** o topo da lista continua legível (título, Exportar, Nova cliente, busca e filtros), e só a tabela rola para o lado.
**Obtido:** a coluna da lista fica com cerca de 290 px. O título quebra no meio da palavra ("Client" / "es"), "3 cadastradas" quebra, a busca fica estreita com o texto cortado e os três filtros se empilham. A tabela rola para o lado como esperado (900 px de conteúdo em 290 px). Sem a ficha, a 1024 px, o filtro "Aniversariantes de dezembro" já cai para uma segunda linha, à direita.
**Correção sugerida:** com a ficha aberta abaixo de ~1280 px, pôr a busca e os filtros em linhas próprias com a largura toda (ou esconder Exportar e Nova cliente atrás de um menu), e não deixar o título quebrar (`numberOfLines={1}`). Outra opção é a ficha cobrir a lista (como gaveta) nessa largura.
**Status:** fechado · conferido em produção (commit 7b78d9e, 14/12/2026).

---

## BUG-039 · Média · Clientes: depois de limpar a busca pelo selo, buscar o mesmo termo de novo não filtra
**Onde:** Computador, Clientes (commit d8c08e4)
**Passos:**
1. Na barra de cima, buscar "carla" e apertar Enter: o endereço vira `/clientes?q=carla`, a lista filtra e aparece o selo "carla" ✕.
2. Clicar no selo: a lista volta inteira, mas o endereço continua `/clientes?q=carla`.
3. Buscar "carla" de novo na barra de cima e apertar Enter.

**Esperado:** a lista filtra de novo e o selo volta.
**Obtido:** nada muda: a lista continua inteira e sem selo. Outro termo ("bru") funciona. Recarregar a página com o endereço do passo 2 traz a busca de volta, que a pessoa já tinha limpado.
**Causa provável:** o selo só faz `setQuery('')` (`src/app/(tabs)/clientes.tsx`, linha 236), e o termo só é recarregado quando o parâmetro `q` muda (linha 76). Como o `q` continua o mesmo, buscar o mesmo termo não dispara nada.
**Correção sugerida:** o selo também limpar o parâmetro (`router.setParams({ q: undefined })`), ou a barra de cima mandar um valor novo a cada Enter.
**Status:** fechado · conferido em produção (commit 9540efc, 14/12/2026).

---

## BUG-040 · Média · Clientes a 1024 px com a ficha aberta: os filtros não quebram linha e "Aniversariantes" fica cortado sob a ficha
**Onde:** Computador, Clientes, janela de 1024 px (commit d8c08e4; volta o problema do BUG-038)
**Passos:**
1. Abrir Clientes a 1024×768.
2. Abrir a ficha de uma cliente.

**Esperado:** os filtros ficam inteiros na coluna da lista e quebram para uma 2ª linha quando não cabem (como em 7b78d9e).
**Obtido:** a coluna da lista tem 372 px, mas a linha de filtros fica com 491 px, numa linha só. "Aniversariantes de dezembro" vai de x 525 a x 696, e a ficha começa em x 644: o filtro aparece cortado em "Aniversariantes de d…". O selo de busca, quando aparece, empurra os filtros ainda mais para a direita. A 1440 px (lista de 708 px) cabe.
**Causa provável:** a linha de filtros tem `flex-wrap`, mas a largura dela não está limitada à da coluna (o pai também cresce para 491 px), então não quebra.
**Correção sugerida:** limitar a linha de filtros à largura da lista (`width: '100%'` ou `alignSelf: 'stretch'` com `minWidth: 0` no pai) para o `flex-wrap` funcionar.
**Status:** fechado · conferido em produção (commit 9540efc, 14/12/2026).

---

## BUG-041 · Média · Barra de cima a 1024 px com pedidos pelo link: o botão "Novo agendamento" sai da tela
**Onde:** Computador, barra de cima, janela de 1024 px (commit f08d2c2)
**Passos:**
1. Ter pelo menos um pedido pelo link aguardando (agendamento `source = online`, `pendente`, no futuro).
2. Abrir qualquer tela (Hoje, Agenda, Clientes, Financeiro) a 1024×768.

**Esperado:** a busca encolhe e "N pedidos pelo link", "Link de agendamento" e "Novo agendamento" cabem na barra, encostados à direita.
**Obtido:** a busca para no mínimo de 200 px, e os botões passam do fim da barra. "Novo agendamento" vai até x 1036 numa janela de 1024 px: fica cortado na borda e o selo N quase some. A 1100 px a busca fica com 240 px e tudo cabe; pela conta, o corte começa abaixo de uns 1060 px. Sem pedidos, cabe a 1024 (busca de 335 px).
**Causa provável:** o `minWidth: 200` da busca, junto com os três botões de largura fixa (159 + 176 + 210 px mais os espaços), passa da largura útil da barra a 1024 px. Antes de f08d2c2 a busca encolhia até ~180 px.
**Correção sugerida:** baixar o mínimo da busca (cabe "Buscar cliente" com ~140 px) ou, abaixo de ~1100 px, encurtar os botões: "N pedidos" sem "pelo link", "Link" ou só o ícone, ou esconder o selo N.
**Status:** fechado · conferido em produção (commit 81946af, 14/12/2026).

---

## BUG-042 · Baixa · Financeiro: voltar ao período traz de volta o filtro antigo
**Onde:** Financeiro, filtros da lista (commit e2f9274), no computador e no celular
**Passos:**
1. Em "Este mês" (dezembro), ligar o filtro Pix.
2. Ir para "Esta semana", ou para o mês anterior.
3. Voltar para "Este mês", ou para dezembro.

**Esperado:** trocar de período limpa os filtros; ao voltar, a lista aparece inteira.
**Obtido:** no outro período a lista aparece sem filtro, mas ao voltar o filtro Pix reaparece: "Pagamento · 1" no computador, "Filtrar · 1" no celular, com o selo e "7 transações · +R$ 508,00". Os selos ficam à vista, então ninguém é enganado, mas não é o que foi pedido.
**Causa provável:** `financeiro.tsx` guarda `{ key: periodKey, f }` e só esconde o filtro quando a chave muda (`filterState.key === periodKey ? … : EMPTY`). Quando a chave volta a ser a mesma, o filtro guardado volta junto.
**Correção sugerida:** zerar o estado quando o período muda (por exemplo, guardar o filtro vazio ao trocar de período, ou um efeito em `periodKey`).
**Status:** fechado · conferido em produção, no computador e na web do celular (commit c052b3c, 14/12/2026).

---

## BUG-043 · Média · Financeiro no computador: a lista "Serviço ▾" sai pela parte de baixo da tela
**Onde:** Financeiro no computador, botão "Serviço ▾" da tabela (commit e2f9274), janela de 1024×768
**Passos:**
1. Ter 9 serviços diferentes no mês (com os dados de exemplo já dá).
2. A 1024×768, abrir "Serviço ▾" com o botão na metade de baixo da tela (no teste, o botão terminava em y 467).

**Esperado:** a lista cabe na tela, ou rola dentro dela até o último item.
**Obtido:** a lista abre para baixo, com altura máxima de 360 px, e vai de y 473 a 833 numa janela de 768 px. Rolando a lista até o fim, "Pedicure (1)" fica em y 772–810, abaixo da borda. A página atrás não rola com a lista aberta, então o último serviço não pode ser marcado sem fechar, rolar a página e abrir de novo. A 1440×900, com o botão em y 533, cabe (último item até y 876).
**Correção sugerida:** limitar a altura da lista ao espaço até o fim da janela (`innerHeight − topo − margem`) ou abrir para cima quando não couber embaixo.
**Status:** fechado · conferido em produção a 1024×768 (commit c052b3c, 14/12/2026).

---

## BUG-044 · Baixa · Plano Free: taxas, retorno e venda de pacote abrem pelo endereço direto
**Onde:** `/ajustes/taxas`, `/ajustes/retorno` e `/pacote/novo` (web, commit c052b3c)
**Passos:** numa conta Free, abrir um desses endereços direto no navegador (favorito ou histórico).
**Esperado:** o aviso de upgrade, como ao tocar no mesmo item dentro do app.
**Obtido:** a tela abre inteira, editável. Em "Vender pacote" a profissional preenche tudo e só vê "Pacotes pré-pagos · Disponível no plano Intermediário" ao tocar em "Vender pacote". O retorno mostra quantas clientes estão na lista ("9 clientes").
**Impacto:** baixo. Pelos menus e botões tudo está bloqueado, e o banco recusou a venda do pacote (nada foi gravado). Não salvei taxas nem prazo de retorno, para não mudar a conta; pelo código, as duas telas não conferem o plano.
**Correção sugerida:** conferir o recurso ao abrir a tela e mostrar o aviso no lugar do formulário.
**Plano Básico (15/12/2026):** o mesmo acontece com `/ajustes/retorno` e `/pacote/novo`, que pedem o Intermediário. `/ajustes/taxas` faz parte do Básico e abre certo. O banco também recusa a venda (`PLAN_LIMIT:packages`).
**Status:** fechado · conferido em produção no Free, a 1440 e 375 px (commit deb0270, 15/12/2026).

---

## Exclusão de conta (CT-CON-09) · 20/11/2026
Conta descartável no Free: Ajustes > Dados do estúdio > Excluir minha conta > digitar EXCLUIR > "Excluir conta para sempre". O app mostra "Sua conta foi excluída", volta ao login e o navegador fica sem dados guardados. SQL: login da conta excluída = 0; VAL-17 (dados sem perfil) = 0; VAL-18 (perfil sem login) = 0. ✅
21/11/2026: a conta descartável do reteste do BUG-012 foi excluída pelo mesmo caminho; o app voltou ao login, sem sessão guardada no navegador. ✅

---

## Regressão: app renomeado para Esmero (commit ae3be2e) · 23/11/2026
Produção web, navegador embutido, conta de teste.
- Sem login: título da aba, login, redefinição de senha, /termos e /privacidade mostram "Esmero"; o link público (qa-estudio) não mostra nome do app. ✅
- Código publicado: PRODID do .ics = `-//Esmero//PT-BR` e UID segue `…@agenda-beleza` (de propósito); rodapé do relatório = "Gerado pelo Esmero em …". ✅
- Com login: agenda, clientes, financeiro e ajustes sem "Agenda Beleza". O cache `agenda-beleza:cache:v1:<id>` continua sendo usado (chaves não mudaram). A fila offline usa as mesmas chaves; ela foi testada no Android em 22/11 (CT-OFF-02/03) e o commit não mexe no store. ✅
- Exportar o financeiro: não deu para abrir na conta de teste (plano Intermediário; o relatório é do Empresarial). O texto do rodapé foi conferido no código publicado.
- Observação (baixa, invisível): o manifesto embutido no código da web (`Constants.manifest`/`expoConfig`) ainda traz `name`, `web.name` e `web.shortName` = "Agenda Beleza", embora o app.json diga "Esmero". Nenhuma tela usa esses campos. Provável config em cache no export. Repassado à sessão principal.
- Reteste da observação (23/11, commit 222d160, export com `--clear`): ✅ o manifesto embutido no `entry-03afe00a….js` traz `name` e `web.shortName` = "Esmero"; nenhum arquivo .js publicado tem "Agenda Beleza". Favicon novo no ar (rosa, calendário e esmalte, 48×48).
- Sugestão (UX, fora do commit): dentro do app, o logo do login, dos Termos e da Política ainda é o emoji 💅, diferente do ícone novo. Repassado à sessão principal.
- Reteste da sugestão (23/11, commit 1ba1731): ✅ o logo do Esmero (imagem com texto alternativo "Logo do Esmero") substituiu o 💅 no login (64 px), na redefinição de senha (56 px) e no topo de /termos e /privacidade (36 px). Nenhuma dessas telas mostra mais o emoji. O 💅 continua, de propósito, em "Boas-vindas! 💅" e nos modelos de WhatsApp.

## Regressão: pacotes do Expo SDK 58 (commit 957385c) · 24/11/2026

Teste rápido na web de produção (build `__common-6a71cad1…`, `entry-31f2b7b1…`), conta de teste "QA Estúdio".

- Console: sem erros do app; só o aviso antigo do expo-notifications na web. Um `ERR_CONNECTION_CLOSED` isolado de rede, sem efeito na tela. ✅
- Agendamento público `/agendar/qa-estudio`: serviços, data, horário e "Seus dados" funcionam (sem enviar). Link Termos ↔ Privacidade OK. ✅
- Abas logadas: Agenda, Clientes, Financeiro e Ajustes abrem pela URL e pela barra de abas; chamadas ao Supabase sem erro. ✅
- Link externo: o botão de WhatsApp da cliente chama `window.open('https://wa.me/<número>', '_blank')` (interceptado, sem abrir). ✅
- Sair (Ajustes > Sair) volta para `/login` e apaga a sessão guardada. ✅
- Entrar de novo: a agenda da semana carrega com os atendimentos; 19 chamadas ao Supabase, todas 200/201/204. ✅
- Pendente: conferir o SDK 58 no celular na próxima build nativa (a build Android instalada ainda usa as versões antigas).

## Regressão: pausa, cancelados, deslocamento, telefone, pacote com vários serviços e repetir ao editar (commits c8c3665 e 0d2c3ac) · 24/11/2026

Web de produção (build `__common-2b71177f…`, `entry-db1b0835…`), conta de teste "QA Estúdio". Dados de teste criados: cliente "QA Telefone Colado".

- Ao abrir: tela branca por causa do cache antigo de pacotes. Ver **BUG-025**. Depois de limpar o cache local, o resto foi testado.
- 1. Telefone colado: "+55 11 98765-4321" vira (11) 98765-4321 no cadastro e fica salvo assim na ficha. Também "0055 11 …" e "011 …" viram (11) …; "55 99123-4567" continua (55) 99123-4567 (DDD 55 preservado). ✅
- 2. Ajustes › Regiões: opção "Sem deslocamento" aparece e salva. Com modelo Híbrido e um bairro, Dados do estúdio mostra "1 bairro · sem deslocamento". ✅ (Desfeito depois: bairro excluído, modelo voltou para Espaço fixo e deslocamento para 30 min.)
- 3. Pausa do almoço: no novo agendamento, 11:45, 12:00 e 12:15 (Manicure 45 min) aparecem em amarelo tracejado; ao tocar, pergunta "Esse atendimento cai na sua pausa (12:00–13:00). Quer agendar mesmo assim?". Na agenda do dia, tocar na faixa PAUSA pergunta o mesmo; "Voltar" fica na agenda e aceitar abre o novo agendamento no horário tocado. ✅
- 4. Cancelados: o atendimento cancelado das 09:00 de 24/11 não aparece mais na agenda do dia; os 4 cancelados da série de teste continuam no histórico da cliente. ✅
- 5. Pacote Manicure + Pedicure, 4 sessões: valor cheio R$ 300,00 (4x R$ 75,00); 10% → − R$ 30,00, total R$ 270,00, R$ 67,50 por sessão; R$ 25,00 → total R$ 275,00, R$ 68,75 por sessão. Nome sugerido "Pacote 4x Manicure + Pedicure". Venda OK (`sell_package_services` 200, SQL aplicado), lançada no Financeiro. No agendamento, o pacote não aparece só com Manicure e aparece com Manicure + Pedicure ("Restam 4 de 4 sessões"). ✅ (Pacote excluído depois; a receita saiu junto.)
- 6. Editar um avulso (26/11 09:00) e ligar Repetir semanal, 4 sessões: aviso "Este agendamento vira a 1ª sessão da série", toast "Série criada · 4 agendamentos na série (este e mais 3)"; criados 03/12, 10/12 e 17/12 no mesmo grupo. ✅ (Série cancelada depois.)
- Observação: no web, o aviso da pausa é o `window.confirm` do navegador.

## Regressão: link para a cliente confirmar ou cancelar (commit 2060753) · 24/11/2026

Web de produção (build `__common-bfc02418…`, `entry-85ab18a9…`), conta de teste "QA Estúdio", cliente de teste "QA Telefone Colado". Criados 2 agendamentos pendentes em 26/11 (09:00 e 11:00).

- 1. Mensagens: "Enviar confirmação no WhatsApp" e "Enviar lembrete no WhatsApp" (URL do wa.me lida sem abrir) terminam com "Confirme ou cancele seu horário: https://projeto-app-beleza.expo.app/confirmar/<código>", com o código do agendamento. O texto do recibo não leva o link. ✅
- 2. Link aberto sem login (sessão retirada do navegador e devolvida depois): mostra logo/iniciais e nome do estúdio, "Olá, QA!" (só o primeiro nome), "Quinta, 26 de novembro", "09:00 às 09:45" e "Manicure". Sem telefone e sem valores. A função `public_appointment` só devolve dados do estúdio, primeiro nome, horário, situação, local e serviços. O local não aparece porque o estúdio de teste não tem endereço (não deu para ver essa linha). ✅
- 3. "Confirmar presença" → "Horário confirmado. Até lá!"; no app, o 09:00 aparece como Confirmado (ícone verde). ✅
- 4. No 11:00, "Não vou poder ir · cancelar" pergunta "Cancelar o horário? Quinta, 26 de novembro, 11:00. O estúdio será avisado na agenda."; depois mostra "Este horário foi cancelado." e o horário some da agenda do app. ✅
- 5. Código aleatório e texto qualquer → "Link não encontrado · Confira o endereço com o estúdio." Horário passado ainda pendente → "Este horário já passou.", sem botões. Concluído → "Atendimento concluído. Obrigada pela visita!", sem botões. ✅
- 6. Ajustes › Mensagens: Confirmação e Lembrete listam `{link}` e a explicação "{link} é o endereço em que a cliente confirma ou cancela o horário…"; Recibo e os outros não. ✅
- Console da build nova sem erros. Limpeza: o 09:00 foi cancelado no app; o 11:00 já tinha sido cancelado pelo link.
- Observação (baixa): trocando de um link para outro sem recarregar a página (navegação interna do app), a tela continua com "Link não encontrado" do código anterior; abrindo do zero, cada link aparece certo. A cliente sempre abre do zero, então não afeta o uso real.
- Observação (baixa, já existia): sem endereço cadastrado, a confirmação sai com a linha "📍 QA Estúdio – " vazia no fim. E o texto do recibo de um horário ainda pendente diz "Total pago".

## Regressão: repetição sem data para acabar (commit f2ca6fb) · 24/11/2026

Web de produção, build `entry-8e6bf803…` / `__common-57d1e7c1…` (a 1ª tentativa achou ainda o build anterior, sem a opção; o deploy foi refeito). SQL `continue_series` já aplicado. Conta de teste, cliente fictícia "QA Telefone Colado", serviço "QA Manicure", sextas às 16:00 a partir de 27/11.

| # | Item | Resultado |
|---|---|---|
| 1 | Repetir › Semanal › Termina "Sem fim": texto explicativo e resumo | ✅ Aparece "Sem fim" ao lado de "Nº de sessões" e "Até uma data", com o texto "O app cria 1 ano de sessões e … Para parar, cancele uma sessão e escolha 'Cancelar este e os próximos'". Cabeçalho: "Toda semana (sexta-feira) · Sem data para acabar". Resumo: "serão criados 52 agendamentos semanais (1 ano, até 19/11)". Botão "Agendar 52 sessões". |
| 1b | Salvar pulando conflito | ✅ Aviso "1 data tem conflito" (01/01, Férias) → "Pular datas com conflito" → 51 sessões de 27/11/2026 a 19/11/2027, todas com regra `FREQ=WEEKLY;INTERVAL=1;BYDAY=FR` (sem COUNT/UNTIL). |
| 2 | Rótulo da sessão | ✅ "Toda semana, sem data para acabar · Sessão 15 de 51". |
| 4 | Editar "este e os próximos" (16:00 → 17:00) na sessão 15 (12/03/2027) | ✅ 37 sessões foram para uma série nova às 17:00, ainda sem fim; as 14 anteriores ficaram às 16:00 com `UNTIL=20270311`. Nenhum dia duplicado. |
| 3 | Cancelar "este e os próximos" na sessão 17 da série nova (02/07/2027) | ✅ 21 sessões canceladas (02/07 a 19/11/2027); as 16 que ficaram ganharam `UNTIL=20270701` e o rótulo perdeu o "sem data para acabar". Depois do F5, o servidor devolveu o mesmo estado (14 + 16 pendentes, 21 canceladas), nenhuma sessão recriada e nenhuma chamada a `continue_series`. |
| 5 | `continue_series` direto (sem criar nada) | ✅ Série com UNTIL → "Esta série tem data para acabar"; série com a última sessão cancelada → "Série encerrada"; grupo inexistente → "Série não encontrada"; sem login → 401 "permission denied". A extensão automática de verdade (última sessão a menos de 180 dias) não foi testada: exigiria esperar meses ou mexer em datas no banco. |

Limpeza: as 51 sessões foram canceladas pelo app ("Cancelar todos da série" nas duas partes); a cliente de teste ficou sem nada em aberto.

Observações (baixa):
- Série diária sem fim: o limite `MAX_OCCURRENCES = 52` corta em 52 dias, não 1 ano, e o resumo diria "1 ano". Repassado à sessão principal, que vai corrigir o texto para "no máximo 52 de cada vez" no próximo commit.
- "Sessão X de N" conta também as canceladas (depois do cancelamento a sessão de 12/03 mostra "Sessão 1 de 37", mas só 16 seguem ativas). Já era assim nas séries com fim.
- Na parte antiga encerrada (`UNTIL=20270311`) o rótulo mostra só "Toda semana", sem a data de fim.

## Regressão: agenda em grade semanal, Dia | Semana | Mês (commit 11931c5) · 24/11/2026

Web de produção (`projeto-app-beleza.expo.app`, build `entry-76887065…` / `__common-2227da29…`), largura de celular (398 px), conta de teste, semana de 22 a 28/11 (hoje = ter 24).

| # | Item | Resultado |
|---|---|---|
| 1 | Seletor e visão Semana | ✅ "Dia \| Semana \| Mês". Semana mostra 7 colunas Dom–Sáb, horas à esquerda e "14 atendimentos na semana · R$ 750,00 previsto" (conferido no cache: 14 ativos, R$ 820,00 brutos menos 2 sessões de pacote de R$ 35,00). |
| 2 | Blocos de atendimento | ✅ Cor por status (pendente amarelo, confirmado verde, concluído azul), primeiro nome, hora e serviço quando cabem (bloco curto mostra nome e hora; "Fernanda" corta em "Ferna…"). Os 17 cancelados da semana não aparecem. Sobreposição lado a lado **não testada**: não há nenhum par de atendimentos ativos sobrepostos na conta (o banco impede). |
| 3 | Folga, dia fechado, pausa e linha de agora | ✅ Domingo (fechado) e quarta 25 (folga) com o número riscado e coluna cinza; quarta mostra "FOLGA" no topo. Pausa 12–13 e horas fora do expediente em cinza. Linha de agora na terça às 06:21. A grade começa às 03:00 porque há um atendimento às 03:30 na quarta (dado de teste antigo). |
| 4a | Toque no bloco | ✅ Abre o atendimento (Amanda, 09:00). |
| 4b | Toque em horário vago | ✅ Sex 27 às 14:00 abre "Novo agendamento" com "Das 14:00 às 15:00" no dia 27. Na pausa (12:00): "Horário na sua pausa… Quer agendar mesmo assim?" e, aceitando, abre às 12:00. Fora do expediente (07:00): "Fora do expediente (09:00–18:00 · pausa 12:00–13:00)". Domingo: "Domingo está como dia fechado". Quarta: "Este dia está marcado como 'Folga'". |
| 4c | Toque no número do dia | ✅ Qui 26 abre a visão Dia em "Qui, 26 de novembro · 2 atendimentos · R$ 195,00 previsto". |
| 4d | Toque num bloqueio de horário | ✅ Criei um bloqueio de teste (sex 27, 15:00–16:00, "Curso"): aparece como caixa cinza tracejada; o toque pergunta "Remover bloqueio? Curso será liberado na agenda." Recusado, ele fica; depois removi o meu bloqueio de teste pelo mesmo diálogo. |
| 5 | Setas e F5 | ✅ "Próximo período" avança 22–28/11 → 29/11–05/12 → 06–12/12; "Período anterior" volta uma semana. Depois do F5 a agenda voltou em Semana, na semana atual (`agenda-beleza:calendar-mode`). |
| 6 | Dia e Mês | ✅ Dia igual à antiga Semana (faixa de 7 dias, lista do dia com pausa). Mês com o calendário e os pontinhos de atendimentos, como antes. |

Console: sem erros novos depois de recarregar (só ficou um 400 antigo, das chamadas diretas a `continue_series` do teste anterior).

Observações (baixa):
- O bloqueio de horário aparece sem o motivo escrito na grade (só no rótulo de acessibilidade); a folga de dia inteiro mostra o motivo.
- Acessibilidade: o rótulo do número do dia diz "1 atendimentos"; as abas Dia/Semana/Mês não informam qual está selecionada (`aria-selected` vazio).
- A semana que cruza o mês (29/11–05/12) aparece como "Dez 2026" no cabeçalho.

## Reteste das observações baixas (commit 9f9cda2) · 24/11/2026

Web de produção (`entry-576d994c…`), 398 px, conta de teste. Dados criados e limpos: 1 bloqueio "Curso" (sex 27, 15:00–16:00, removido) e 1 série semanal de 4 sessões da cliente fictícia "QA Telefone Colado" (sextas 16:00, 27/11 a 18/12, todas canceladas no fim).

| # | Observação anterior | Resultado |
|---|---|---|
| 1 | Bloqueio de horário sem o motivo na grade | ✅ O bloco mostra "Curso" dentro da caixa tracejada. |
| 2 | Semana que cruza o mês aparecia como "Dez 2026" | ✅ 29/11–05/12 mostra "Nov–Dez" com "2026" embaixo; 27/12–02/01 mostra "Dez–Jan" com "2026/27"; 06–12/12 continua "Dez 2026". |
| 3 | Rótulo de acessibilidade "1 atendimentos" | ✅ "25 de novembro, 1 atendimento. Abrir o dia" (plural nos demais). |
| 4 | Abas Dia/Semana/Mês sem `aria-selected` | ✅ A aba ativa vem com `aria-selected=true` e as outras com `false`, e o valor muda ao trocar. |
| 5 | "Sessão X de N" contava as canceladas | ✅ Série de 4 com a 2ª cancelada ("Cancelar apenas este"): as ativas mostram "Sessão 1 de 3", "2 de 3", "3 de 3"; a cancelada mostra só "Toda semana", sem posição. Nas sessões canceladas das séries antigas também não aparece posição. |
| 6 | Parte encerrada da série sem a data de fim | ✅ "Toda semana, até 11/03/2027" e "Toda semana, até 01/07/2027" (séries do teste do f2ca6fb); série criada com "Até uma data": "Toda semana, até 07/01/2027 · Sessão 1 de 6". Série com nº de sessões continua "Toda semana · Sessão 1 de 3". |
| 7 | `/confirmar` mostrava o resultado do link anterior ao trocar de link sem recarregar | ✅ Trocando inválido → A → B → cancelado → inválido pela navegação interna, a tela fica em branco enquanto carrega e depois mostra o horário certo de cada link (27/11, 18/12, "Este horário foi cancelado.", "Link não encontrado"). Nada do link anterior aparece. |
| 8 | Mensagem de confirmação com "📍 QA Estúdio – " vazio | ✅ Sem endereço cadastrado a linha fica "📍 QA Estúdio" (WhatsApp interceptado, nada enviado). |
| 9 | Recibo de horário pendente dizia "Total pago" | ✅ Pendente: "Total R$ 50,00" na tela e "💳 *Total: R$ 50,00*" no WhatsApp, com o aviso "Este atendimento ainda não foi marcado como concluído." Concluído continua "Total pago R$ 35,00" / "*Total pago: R$ 35,00* (Crédito)". |

**Status:** as 9 observações baixas dos testes de 2060753, f2ca6fb e 11931c5 estão fechadas. Segue sem teste apenas a sobreposição lado a lado na grade (não há atendimentos sobrepostos na conta).

## Regressão: nome Bellaflow (00cbec0, 9dd757b) e deslocamento aplicado aos já marcados (f1455a1) · 24/11/2026

Web de produção (`entry-42bf09a3…`, `__common-b8c2943a…`), 398 px, conta de teste (plano Pro, modo Híbrido). SQL `20261211000000_deslocamento_aplicar_marcados.sql` rodado pelo usuário antes do deploy.

### A) Nome Bellaflow

| Item | Resultado |
|---|---|
| Título da página | ✅ "Bellaflow" (HTML servido e aba). |
| Login, redefinir senha, Termos, Privacidade | ✅ Todos mostram "Bellaflow" (Termos e Privacidade também no texto: "uso do Bellaflow", "marca Bellaflow"). |
| Rodapé do relatório do Financeiro | ⚠️ Não deu para gerar pela tela: na conta de teste (Pro) "Exportar" mostra a oferta do plano Empresarial. O texto "Gerado pelo Bellaflow em" está no bundle publicado (`__common`). |
| "Esmero" / "Agenda Plena" | ✅ Zero ocorrências no HTML e em todos os JS carregados (runtime, common, entry, layout, login, redefinir-senha, termos, privacidade). No código, só restam em `docs/ux/` e em comentários de migrações antigas (não chegam ao usuário). |

### B) Deslocamento: "Aplicar aos já marcados?"

Estado inicial da conta: Híbrido, "Sem deslocamento", 1 atendimento a domicílio já existente (hoje 15:45, confirmado, de outra cliente). Criei 6 atendimentos a domicílio para a cliente fictícia "QA Telefone Colado" (endereço fictício), sextas e sábados 27–28/11.

| # | Passo | Resultado |
|---|---|---|
| 5 | Trocar e escolher "Voltar" | ✅ 0 → 30 min: "Você tem 1 atendimento a domicílio marcado com outro tempo de deslocamento…"; com "Voltar" o ajuste ficou 30 e o atendimento existente seguiu +0. Repetido 30 → 45 com "Voltar": depois do F5 o servidor devolveu 45 min e todos os atendimentos como estavam. |
| 1 | Criar a domicílio com 30 min | ✅ Formulário mostra "Das 09:00 às 10:00 … + 30 min de deslocamento"; `busy_until` = fim + 30. |
| 2 | 30 → 15 min + "Aplicar" | ✅ Pergunta com a contagem certa (5: os 4 de teste + o existente), toast "Deslocamento atualizado · 5 atendimentos atualizados." Agenda (Dia, 27/11) mostra "Deslocamento · 15 min" nos dois atendimentos. |
| 3 | "Sem deslocamento" + "Aplicar" | ✅ Toast "5 atendimentos atualizados."; o bloco "Deslocamento" sumiu da agenda. |
| 4 | Voltar a 30 min com um atendimento colado (27/11 09:00–10:00 e 10:15) | ✅ Pergunta com 6; toast "5 atendimentos atualizados. 1 ficaram como estavam, porque o novo tempo encostaria no atendimento seguinte." O das 09:00 ficou +0, os outros +30. |
| 6 | Cancelados, concluídos e passados não mudam | ✅ O cancelado (28/11 16:00) ficou +30 em todas as trocas e nunca entrou na contagem. Concluído e passado não testados na tela (concluir lançaria receita no Financeiro; não havia atendimento a domicílio passado); o filtro está na função (`status in ('pendente','confirmado') and starts_at >= now()`). |
| 7 | Padrão da coluna `travel_buffer_minutes` = 0 | ✅ O usuário rodou no SQL Editor `select column_default from information_schema.columns where table_name='profiles' and column_name='travel_buffer_minutes'`: voltou `0` (contas novas começam "Sem deslocamento"). |

Limpeza: os 5 atendimentos de teste ativos foram cancelados; o ajuste voltou a "Sem deslocamento" com "Aplicar" (1 atendimento atualizado: o existente voltou a +0); modo Híbrido mantido; o endereço fictício salvo na ficha da cliente de teste foi apagado.

Observações (baixa):
- Texto da pergunta com "Sem deslocamento": "Quer deixar eles com sem deslocamento também?" (melhor: "Quer deixar eles sem deslocamento também?").
- Toast com 1 pulado: "1 ficaram como estavam" (singular: "1 ficou como estava").

## Regressão: segurança, CSP no site e logo só imagem até 2 MB (commit b951814) · 29/11/2026

Web de produção (`entry-a0532752…`, só o `index.html` mudou), 398 px, conta de teste (plano Pro). SQL `20261212000000_logos_limite_upload.sql` rodado pelo usuário antes do deploy. A página traz `<meta http-equiv="Content-Security-Policy">` (default/script `'self'`, connect para Supabase, Sentry, PostHog, ViaCEP e exp.host) e `referrer` `strict-origin-when-cross-origin`.

### A) CSP

| Item | Resultado |
|---|---|
| Telas percorridas com um ouvinte de `securitypolicyviolation` | ✅ Nenhum bloqueio em: Agenda (Dia, Semana, Mês), Clientes, ficha da cliente, Financeiro, Ajustes, Dados do estúdio, Modelos de mensagem, Regiões, Novo agendamento, detalhe do atendimento, comprovante ("Baixar imagem" gera o PNG; download interceptado), página pública `/agendar/qa-estudio` (com serviço escolhido), `/confirmar/<código inválido>`, `/termos` e `/privacidade` (sem login). Console sem nenhuma mensagem "Content Security Policy". |
| Exportar relatório e planilha | ⚠️ Não testado: em Clientes e Financeiro, "Exportar" mostra a oferta do plano Empresarial na conta de teste (Pro). |
| PostHog | ✅ `us-assets.i.posthog.com/…/config` e `us.i.posthog.com/batch/` com 200. |
| Supabase | ✅ REST, RPC e Storage com 200/201/204; imagem pública do Storage carrega (img-src). |
| CEP (ViaCEP) | ✅ CEP público 01310-100 preencheu Rua, Bairro, Cidade e UF (`viacep.com.br/ws/…/json/` 200). Não foi salvo. |

### B) Logo (Ajustes › Dados do estúdio)

A conta não tinha logo. Arquivos gerados no navegador e entregues ao seletor de arquivo.

| # | Caso | Resultado |
|---|---|---|
| 1 | PNG de 9 KB | ✅ Enviado (Storage 200), vira o logo e aparece na tela (imagem de 300 px carregada). |
| 2a | PNG de 4,8 MB | ✅ "Imagem muito grande · O logo pode ter até 2 MB." Nada enviado. |
| 2b | GIF e SVG | ✅ "Formato não aceito · Escolha uma imagem PNG, JPG ou WEBP." Nada enviado. |
| 2c | Arquivo de texto | ✅ Nada enviado, mas sem mensagem (ver observação). |
| 3 | Limite no próprio Storage (envio direto pela API com a sessão da conta, sem passar pelo app) | ✅ texto/plain e image/gif → 415 `InvalidMimeType`; PNG de 4,8 MB → 413 `EntityTooLarge`. Ou seja, o bucket está com o limite de 2 MB e só PNG/JPG/WEBP (não precisou do SQL Editor). |

Limpeza: como a tela não tem "remover logo", o campo `logo_url` voltou a vazio pela API com a sessão da conta e o arquivo enviado foi apagado; a pasta da conta no bucket ficou vazia e a tela voltou a "Adicionar foto ou logo".

### C) Login e logout na web

✅ Login pelo usuário no painel funcionou como antes; "Sair" pergunta "Sair da conta?", volta para `/login` e apaga a sessão e a cópia local (`agenda-beleza:cache`). A criptografia do login e da cópia offline só existe no Android/iOS e não foi testada aqui.

Observação (baixa):
- Na web, se chegar ao seletor um arquivo que não é imagem nem vídeo (só acontece se a pessoa trocar o filtro da janela de arquivos para "Todos os arquivos"), o `expo-image-picker` lança "Unsupported file type: text/plain" sem tratamento (erro no console) e nada aparece na tela. Sugestão: `try/catch` em `pickLogo` com o aviso "Formato não aceito".

## Regressão: excluir serviço e seletor Dia/Semana/Mês (commit 0323004) · 29/11/2026

Web de produção (`entry-c9d66e53…`), conta de teste. SQL `20261213000000_excluir_servico.sql` rodado pelo usuário antes do deploy.

### A) Excluir serviço

| # | Item | Resultado |
|---|---|---|
| 1 | Lixeira e confirmação | ✅ Cada linha tem "Excluir <nome>"; a confirmação diz "Excluir serviço? · "<nome>" sai da sua lista e não aparece mais para agendar. Agendamentos, pacotes e o financeiro que já usaram este serviço continuam guardados." |
| 2 | Serviço nunca usado ("QA excluir 1", R$ 25) | ✅ `rpc/delete_service` 200, toast "Serviço excluído", contagem 6 → 5 ativos. Depois do F5 não volta, e não existe mais no banco. |
| 3 | Serviço já usado ("QA excluir 2", R$ 30): 1 atendimento (04/12 10:00) e 1 pacote de 4 sessões (R$ 120) | ✅ Toast "Serviço excluído · O histórico com este serviço continua guardado."; sai da lista e da contagem (7 → 6 ativos, desativados continuam 3). Não aparece no novo agendamento, no vender pacote nem em `/agendar/qa-estudio`. Atendimento, comprovante ("QA excluir 2 · R$ 30,00 · Total R$ 30,00"), ficha da cliente e editar pacote ("QA excluir 2 · R$ 120,00 no Pix") continuam com nome e preço. Depois do F5 continua fora. ⚠️ Ver **BUG-026**: as 4 sessões do pacote ficaram sem como agendar. |
| 4 | Excluir pela tela de edição ("QA excluir 3", nunca usado) | ✅ Botão "Excluir serviço" → mesma confirmação → toast e volta para a lista (5 ativos). |
| 5 | Banco | ✅ Lido pela API com a sessão da conta (sem SQL Editor): só sobrou "QA excluir 2" com `active=false` e `removed_at` preenchido; "QA excluir 1" e "3" foram apagados de vez. |

Limpeza: pacote de teste excluído (sai a receita de R$ 120 do Financeiro) e atendimento de teste cancelado; "QA excluir 2" fica no banco só como histórico (não aparece em lugar nenhum).

### B) Seletor Dia/Semana/Mês na largura de celular

Medido na semana atual ("Nov–Dez / 2026"), na semana de virada do ano ("Dez–Jan / 2026/27") e no Mês ("Dez 2026"). Para simular fonte maior, usei zoom da página (aumenta também os espaçamentos, então é um pouco mais rigoroso que a fonte do Android).

| Largura | Fonte 100% | Fonte maior |
|---|---|---|
| 360 px | ✅ "Semana" em 1 linha; "Nov–Dez", "Dez–Jan", "2026/27" e "Nov 2026" inteiros | ⚠️ A 110% o título já corta ("Dez…"); a 130% some (largura 0). "Semana" segue em 1 linha. |
| 390 px | ✅ tudo inteiro | ✅ 110% inteiro; ⚠️ 115% corta "Dez–Jan" e "Dez 2026" |
| 412 px | ✅ tudo inteiro | ✅ 115% inteiro; ⚠️ 130% corta |

Observação (baixa): com fonte grande o seletor ocupa a largura e o título do período encolhe até cortar ou sumir. Sugestão: deixar o título com largura mínima (ex.: `minWidth` + `adjustsFontSizeToFit`) ou passar o seletor para a linha de baixo quando não couber. Conferir no celular com a fonte do sistema em 110–130% no próximo build. Também na grade com fonte grande, o motivo da folga quebra no meio da palavra ("FÉRIA / S").

## Reteste: BUG-026, cabeçalho da Agenda com fonte grande e rótulo da folga (commit 561b438) · 29/11/2026

Web de produção (`entry-7e1d1973…`), conta de teste. Criei os serviços "QA pct excluido" (R$ 30) e "QA pct desativado" (R$ 35), vendi um pacote de 4 sessões de cada para a cliente fictícia "QA Telefone Colado", excluí o primeiro e desativei o segundo, e recarreguei a página antes de testar.

| # | Item | Resultado |
|---|---|---|
| 1 | Novo agendamento para a cliente com os pacotes | ✅ Os dois serviços aparecem na lista. Escolhendo o excluído aparece "Usar crédito do pacote · Pacote 4x QA pct excluido · Restam 4 de 4 sessões" e "Pago com pacote"; **salvou** (04/12 11:00, ligado ao pacote). O mesmo com o desativado (04/12 14:00). Depois do F5 os dois atendimentos vieram do servidor com o serviço e o pacote certos. |
| 2 | Novo agendamento para outra cliente (sem o pacote) | ✅ Nenhum dos dois serviços aparece. |
| 3 | Pacote sem sessões sobrando | ✅ Reduzi o pacote do serviço excluído para 1 sessão (a já agendada): o serviço excluído sai da lista dessa cliente; o desativado (pacote com 3 sobrando) continua. Pacote vencido ou concluído não foi montado na tela (a validade conta da venda, sempre no futuro); a regra (`status === 'active' && !isExpired && créditos > 0`) está em `packageServiceIds`. |
| 4 | Cabeçalho da Agenda com fonte maior (zoom da página) | ✅ 360 px a 110% e 130%, 390 px a 115% e 130%, 412 px a 130%: o seletor Dia/Semana/Mês desce para a linha de baixo e "Nov–Dez / 2026", "Dez–Jan / 2026/27" e "Dez 2026" ficam inteiros, sem rolagem horizontal. A 100% (e 412 px a 115%) o seletor continua na mesma linha. |
| 5 | Rótulo da folga na grade | ✅ A 100% e 110% "FÉRIAS" fica em 1 linha. A 130% de zoom da página ainda quebra ("FÉRIA/S"), como previsto: o zoom da web aumenta tudo; no celular o rótulo não cresce mais com a fonte (conferir no próximo build). |

Limpeza: os 2 atendimentos de teste cancelados, os 2 pacotes excluídos (receitas saem do Financeiro) e os 2 serviços excluídos (ficam só como histórico); contagem de volta a "5 serviços ativos · 3 desativado(s)".

## Regressão: pacote nos detalhes e crédito de pacote ao editar (commit c7c7d79) · 30/11/2026

Web de produção (`entry-abec4e5b…`), conta de teste. SQL `20261214000000_pacote_ao_editar.sql` rodado pelo usuário antes do deploy. Vendi "Pacote 4x QA Manicure" (R$ 200, Pix, validade 90 dias → 28/02/2027) para a cliente fictícia "QA Telefone Colado".

### A) Cartão do pacote nos detalhes

| # | Item | Resultado |
|---|---|---|
| 1 | Agendamento com crédito do pacote (07/12 10:00) | ✅ Abaixo do total ("Crédito do pacote − R$ 50,00 · A receber R$ 0,00") aparece o cartão "Pacote 4x QA Manicure · Restam 4 de 4 sessões · válido até 28/02/2027 · Editar". |
| 2 | Tocar no cartão | ✅ Abre `/pacote/editar?id=…` do pacote certo ("0 sessões usadas · 1 agendada"). |
| 3 | Agendamento sem pacote | ✅ Sem cartão. |

### B) Crédito do pacote ao editar

| # | Item | Resultado |
|---|---|---|
| 1 | Agendamento sem pacote (07/12 11:00) → editar → marcar | ✅ A opção aparece ("Usar crédito do pacote · Pacote 4x QA Manicure · Restam 4 de 4 sessões (1 já agendada)"). Salvo: "A receber R$ 0,00" e o cartão aparece. Depois do F5 a ficha mostra "0 de 4 sessões usadas · 2 agendadas · 2 para agendar". |
| 2 | Editar e desmarcar | ✅ Volta a "Total R$ 50,00", sem cartão; o crédito volta (só 1 agendamento ligado ao pacote). |
| 3 | Trocar o serviço do pacote (QA Manicure → Pedicure) | ✅ A opção some; ao salvar aparece "Tirar do pacote? · Sem todos os serviços do pacote "Pacote 4x QA Manicure", esta sessão deixa de usar o pacote…" e o atendimento fica Pedicure R$ 40, sem pacote. |
| 4 | Pacote sem sessão livre (reduzido para 1 sessão, já agendada) | ✅ Não aparece como opção para outro agendamento da cliente; no próprio agendamento que já usa o pacote ele continua aparecendo ("Restam 1 de 1 sessões (1 já agendada)"). |
| 5 | Só o pacote numa sessão de série (semanal, 09/12, 16/12, 23/12) | ✅ Editando a de 16/12 e marcando o pacote, salvou sem perguntar "só esta / esta e as próximas"; só a de 16/12 ficou com o pacote, horário e regra da série iguais. |
| 6 | `rpc/set_appointment_package` pela API (sessão da conta) | ✅ Pacote de outra cliente → "Pacote não encontrado para esta cliente"; agendamento concluído → "Só dá para mudar o pacote de um agendamento em aberto"; sem os serviços do pacote → "O atendimento precisa ter todos os serviços do pacote"; sem sessão livre → "O pacote não tem mais sessões disponíveis"; pacote vencido (validade trocada para 01/11/2026 só para o teste e depois devolvida) → "Pacote vencido ou encerrado"; agendamento inexistente → "Agendamento não encontrado"; sem login → 401. Válido → 200, e `null` desfaz → 200. |

Limpeza: os 5 agendamentos de teste cancelados (incluindo a série) e o pacote excluído (a receita sai do Financeiro).

Observação (baixa):
- O cartão dos detalhes mostra "Restam 4 de 4 sessões" mesmo com sessões já agendadas (o rótulo de leitor de tela também: "4 de 4 sessões restantes"); a ficha mostra "2 agendadas · 2 para agendar" e o formulário "(1 já agendada)". Sugestão: no cartão, "Restam 4 de 4 sessões (2 agendadas)" ou "2 para agendar", como na ficha.

## Regressão: assinaturas pelo Google Play com RevenueCat, parte web (commit c0f0cff) · 04/12/2026

Web de produção (`entry-ae5348ef…`). Na web a cobrança segue desligada de propósito; a compra no Android (build novo + Play Console + RevenueCat) e a Edge Function `billing-sync` (não publicada) ficam para depois; as regras dela estão nos testes unitários `__tests__/unit/billing-test.ts` (CT-PAG-01..05).

| # | Item | Resultado |
|---|---|---|
| 1 | `/privacidade`, seção 4 e transferência internacional | ✅ Seção 4 tem "RevenueCat (RevenueCat, Inc.): confirmação das assinaturas compradas pelo Google Play, identificadas pelo código interno da conta (não recebe dados de cartão nem dados das clientes);" e o último item da lista termina em "…cobrança das assinaturas pela web.". Transferência internacional: "Supabase, Expo, Sentry, PostHog e RevenueCat". |
| 2 | `/excluir-conta` sem login | ✅ Abre deslogado ("Excluir sua conta", "Última atualização: 4 de dezembro de 2026", DataCore Solutions, e-mail contato@datacoresolutions.com.br) com o link "Política de Privacidade" no topo. Aberta direto (visitante do site) não mostra voltar nem "Entendi", de propósito (`legal-page`: só com `?from=app`); com `?from=app` aparecem "Voltar" e "Entendi", e os dois saem da página (deslogado, vão para `/login`). |
| 3 | Ajustes › Assinatura (logado) | ✅ Ajustes mostra "Plano Intermediário · Assinatura ativa · Ver planos"; a tela de planos é a mesma de antes ("Mudar para o Básico", "Seu plano atual", "Assinar o Empresarial"). "Assinar o Empresarial" mostra "Assinatura em breve · O pagamento das assinaturas ainda não foi ativado. Em breve você poderá assinar por aqui." Não aparecem "Restaurar compras", "Gerenciar assinatura" nem texto da Google Play; nenhuma janela nem chamada de rede nova ao tocar. |
| 4 | Console e bundle | ✅ Nenhum bloqueio de CSP (ouvinte de `securitypolicyviolation`) e console sem erros. Nos 13 JS carregados não há `react-native-purchases`/`RNPurchases`/`api.revenuecat.com`; "RevenueCat" só aparece nos textos da Política. Rede só para o próprio site, Supabase e PostHog. |

## Regressão: novo endereço bellaflow.expo.app e plano Empresarial "Em breve" (commits 2110846 e 9e3d143) · 04/12/2026

Web de produção no novo endereço `https://bellaflow.expo.app` (build `__common-62e6576c…`, `entry-131520a5…`), largura de celular. O endereço antigo (`projeto-app-beleza.expo.app`) ainda responde com o build anterior; daqui para frente os testes usam só o novo. Como é outro site, o login do endereço antigo não vale: o usuário entrou de novo no painel.

| # | Item | Resultado |
|---|---|---|
| 1 | Link de agendamento | ✅ "Compartilhar link de agendamento" (Ajustes) copia `https://bellaflow.expo.app/agendar/qa-estudio`; em Dados do estúdio o link mostrado, o "Copiar link" e o "WhatsApp" usam o mesmo endereço. Aberto sem login, a página de agendamento carrega com os serviços (sessão tirada do navegador por alguns segundos e devolvida, sem digitar senha). |
| 2 | Link de confirmação nas mensagens | ✅ Confirmação e lembrete no WhatsApp (interceptados, nada enviado) terminam com "Confirme ou cancele seu horário: https://bellaflow.expo.app/confirmar/<código>"; o link abre no novo endereço com o horário certo. |
| 3 | Páginas públicas | ✅ `/privacidade`, `/termos` e `/excluir-conta` abrem em bellaflow.expo.app, com os links entre elas relativos. Nenhum "projeto-app-beleza" no HTML nem nos JS carregados; "bellaflow.expo.app" só no `__common`. |
| 4 | "Esqueci minha senha" | ✅ Feito pelo usuário: o e-mail "Reset your password" chegou (04/12, 18:31) e o link "Reset password" abriu `https://bellaflow.expo.app/redefinir-senha` com "Crie uma nova senha". |
| 5 | Ajustes › Assinatura | ✅ Card Empresarial com o selo "Em breve" e o botão "Em breve" desabilitado; "Mudar para o Básico" ativo e "Seu plano atual" (Intermediário) como antes. |
| 6 | Exportar em Clientes e Financeiro | ✅ Os dois abrem "Relatórios em PDF e planilha · Em breve no plano Empresarial · Estamos preparando este plano. Avisaremos quando chegar." só com "Entendi", que fecha o aviso; sem "Assinar". |
| 7 | Console | ✅ Sem erros nem bloqueios de CSP; rede só para o próprio site, Supabase e PostHog. |

Limpeza: o atendimento de teste criado para o item 2 (11/12 10:00, cliente fictícia "QA Telefone Colado") foi cancelado.

Observação (baixa): o e-mail de redefinição ainda é o modelo padrão do Supabase, em inglês ("Reset your password", remetente "Supabase Auth", rodapé "powered by Supabase"). Sugestão: personalizar em Supabase › Authentication › Email Templates (texto em português com o nome Bellaflow) e, para trocar o remetente, configurar um SMTP próprio.

## Teste: e-mail de redefinição de senha com SMTP próprio (Resend) · 04/12/2026

Sem deploy, só configuração no Supabase (envio pelo Resend, modelos de `docs/supabase/emails/`). Feito pelo usuário na conta de teste (conta Outlook), com prints.

| # | Item | Resultado |
|---|---|---|
| 1 | "Esqueci minha senha" em bellaflow.expo.app/login | ✅ Pedido feito sem erro. |
| 2 | E-mail recebido | ✅ Remetente "Bellaflow" `<nao-responda@avisos.bellaflow.dev.br>` (não mais "Supabase Auth"); assunto "Bellaflow: crie uma nova senha"; texto em português ("Crie uma nova senha", "Recebemos um pedido…", botão "Criar nova senha", aviso de uso único e link de reserva). ⚠️ Chegou no **Lixo Eletrônico** do Outlook: ver **BUG-027**. |
| 3 | Botão "Criar nova senha" | ✅ Abre `https://bellaflow.expo.app/redefinir-senha` com "Crie uma nova senha" (a senha não foi trocada). |
| 4 | SPF/DKIM nos cabeçalhos | ⏳ Não conferido na mensagem. No DNS público: SPF do Resend em `send.avisos.bellaflow.dev.br` e chave DKIM `resend._domainkey.avisos.bellaflow.dev.br` publicados; **DMARC ausente** (ver BUG-027). |

Observação (baixa): o rodapé do modelo diz "Bellaflow · Agenda de Beleza"; conferir se é o slogan desejado (lembra o nome antigo "Agenda Beleza").

## Regressão: links do e-mail de login no próprio domínio (commit 18c1d11) · 04/12/2026

Web de produção (`entry-181aaccf…`). Os modelos "Reset password" e "Confirm sign up" do Supabase passaram a apontar para `{{ .SiteURL }}/redefinir-senha?token_hash=…&type=recovery` e `{{ .SiteURL }}/confirmar-email?token_hash=…&type=email` (o usuário colou e salvou os modelos antes do teste).

| # | Item | Resultado |
|---|---|---|
| 1 | Links inválidos | ✅ `/redefinir-senha?token_hash=x&type=recovery` e `/confirmar-email?token_hash=x&type=email` chamam `auth/v1/verify` (403) e mostram "Link inválido ou expirado"; o `token_hash` some da barra de endereço. `/confirmar-email` sem parâmetros mostra o mesmo, sem chamar o servidor. |
| 2 | E-mail de redefinição (feito pelo usuário numa conta Gmail) | ✅ O link em texto começa com `https://bellaflow.expo.app/redefinir-senha?token_hash=…&type=recovery` (nada de supabase.co); o botão abre "Crie uma nova senha"; abrindo o mesmo link de novo aparece "Link inválido ou expirado". |
| 3 | Gmail: pasta e cabeçalhos | ✅ Chegou na caixa de entrada. "Mostrar original": SPF PASS, DKIM PASS (domínio `avisos.bellaflow.dev.br`) e DMARC PASS. |
| 4 | Confirmar cadastro | ⏳ Não testado: exige criar conta nova em produção com um e-mail novo (fica para quando houver um e-mail de teste e a confirmação estiver ligada no Supabase). |

Observação (baixa): nas telas "Link inválido ou expirado" de `/redefinir-senha` e `/confirmar-email` não há botão; o texto manda pedir outro link no app ou entrar, mas a pessoa precisa digitar o endereço do login. Sugestão: botão "Ir para o login" (`/login`).

## Reteste: botão "Ir para o login" nas telas de link inválido (commit cf6b5cc) · 04/12/2026

Web de produção (`entry-7fbec70a…`), largura de 360 px. Corrige a observação baixa do teste de 18c1d11.

| # | Tela | Resultado |
|---|---|---|
| 1 | `/redefinir-senha?token_hash=x&type=recovery` | ✅ "Link inválido ou expirado" com o botão "Ir para o login" logo abaixo do texto; tocar leva a `/login`. |
| 2 | `/confirmar-email?token_hash=x&type=email` e `/confirmar-email` sem parâmetros | ✅ Mesma tela e mesmo botão; tocar leva a `/login`. Sem parâmetros, nenhuma chamada ao servidor. |
| 3 | Largura de celular | ✅ Nas três, o botão tem a largura do conteúdo (312 px, alinhado ao texto, de x=24 a 336 em 360), sem corte e sem rolagem horizontal. |
| 4 | Console | ✅ Só os 403 esperados do `auth/v1/verify` com código falso. |

## Regressão: exportação no plano Intermediário (commit baa9f18) · 04/12/2026

Web de produção (`__common-4b99585c…`), conta de teste no Intermediário (`planTier=pro`, assinatura ativa). `FEATURES.export` passou de Empresarial para Intermediário.

| # | Item | Resultado |
|---|---|---|
| 1 | Ajustes › Assinatura | ✅ O card Intermediário lista "Clientes e financeiro em planilha e PDF" (com "Seu plano atual"); o Empresarial não lista mais "Relatórios em PDF e planilha" e segue com o selo e o botão "Em breve". |
| 2a | Clientes › Exportar | ✅ Abre "Exportar base de clientes" (Todas / Apenas inativas, 17 clientes), sem aviso de plano. "Exportar planilha (Excel)" gera `clientes-2026-12-04.xlsx` e "Exportar em CSV" gera `clientes-2026-12-04.csv` (downloads interceptados, arquivos não salvos). |
| 2b | Financeiro › Exportar | ✅ Abre "Exportar financeiro" com períodos (Mês atual, Mês anterior, Últimos 90 dias, Personalizado), sem aviso de plano. Em "Mês anterior" (novembro, 28 movimentações): o PDF abre a janela de impressão com o título "relatorio-financeiro-novembro-de-2026", "QA Estúdio" e o rodapé "Gerado pelo Bellaflow em 04/12/2026" (fecha o ⚠️ do rodapé no teste do nome Bellaflow); Excel gera `financeiro-novembro-de-2026.xlsx` e CSV gera `financeiro-novembro-de-2026.csv`. |
| 3 | Conta Free ou Básico ("Disponível no plano Intermediário") | ⏳ Não testado: a conta de teste é Intermediário e trocar o plano exige SQL do usuário. A regra está em `src/constants/plans.ts` (`minPlan: 'pro'`). |
| 4 | Console | ✅ Sem erros do app. Os únicos registros foram 403 antigos (testes de link inválido) e um bloqueio de CSP `connect-src blob:` causado pela minha própria interceptação (um `fetch` do arquivo gerado), não pelo app. |

## Regressão: serviços na grade da semana e anotações de exemplo (commit 65d8581) · 05/12/2026

Web de produção (`__common-09553c02…`), conta de teste. Para os nomes longos criei o serviço temporário "QA Coloração com hidratação profunda" (30 min) e 3 agendamentos da cliente fictícia "QA Telefone Colado": só ele (07/12 09:00), ele + Pedicure (07/12 10:00) e Pedicure + QA Manicure + ele (09/12 09:00).

| # | Item | Resultado |
|---|---|---|
| 1 | Grade a 360 px | ✅ Cada serviço numa linha (`nowrap`, `text-overflow: ellipsis`), cortado com "…" ("QA C…", "+ Pe…", "Pedic…", "+ QA…"); o segundo e o terceiro começam com "+ ". Nenhuma palavra partida em duas linhas. |
| 2 | Grade no desktop (1280 px, blocos de 175 px) | ✅ "QA Coloração com hidratação profunda" termina em "…"; "+ Pedicure" e "+ QA Manicure" aparecem inteiros. |
| 3 | Bloco curto (30 min) | ✅ Mostra só o primeiro nome da cliente, sem hora nem serviço, e não invade o bloco seguinte. |
| 4 | Anotações dos dados de exemplo | ✅ No código publicado (`mock.ts` dentro do `__common`), as 10 anotações são as novas e genéricas ("Prefere horários pela manhã. Pele sensível…", "Alergia a produtos com fragrância forte.", "Sempre chega 10 minutos antes. Paga no Pix." etc.); nenhuma cita unha, cílios, henna ou fibra ("Brow lamination" continua só como nome de serviço de exemplo). |
| 5 | Carregar e remover os exemplos numa conta | ⏳ Não testado na tela: a conta de teste já tem as clientes de exemplo de antes (carregadas sem a marca `is_example`), então "Carregar dados de exemplo" para com "Exemplos já carregados" (regra de não duplicar); testar exige uma conta nova. Observação: as clientes de exemplo antigas dessa conta continuam com as anotações antigas (ex.: "Henna nº 2…"), porque o texto novo só vale para exemplos carregados daqui para frente. |

Limpeza: os 3 agendamentos de teste cancelados e o serviço temporário excluído (fica só como histórico); contagem de volta a "5 serviços ativos · 3 desativado(s)".

Observação (baixa): na grade, se o atendimento tem mais serviços do que cabem no bloco, os que sobram somem sem aviso (pelo código: um bloco de 1 h com 3 serviços mostra nome, hora e só o 1º serviço; não montei esse caso na tela). Sugestão: na última linha que couber, "+ N serviços".

## Testes com conta nova: confirmação de cadastro, avisos de plano e dados de exemplo · 05/12/2026

Web de produção (`bellaflow.expo.app`, versão 65d8581). Com autorização do usuário, ele criou uma conta nova pelo site (e-mail e senha digitados por ele); no fim a conta foi excluída pela tela (Ajustes › Dados do estúdio › Excluir minha conta, confirmação "EXCLUIR", `functions/v1/delete-account` 200). Para os planos, o usuário rodou SQL só nessa conta nova (Free: `subscription_status='canceled'`; Básico: `plan_tier='basic', subscription_status='active'`).

### 1) E-mail de confirmação de cadastro

⏸️ **Adiado: confirmação desligada por decisão do usuário** (05/12/2026). O cadastro (`auth/v1/signup` 200) já devolveu a sessão e o app abriu logado, sem enviar e-mail. Ou seja, a **confirmação de e-mail está desligada** no Supabase (Authentication › Sign In / Providers › Email › "Confirm email"). O modelo "Confirm sign up" e a página `/confirmar-email` (link inválido com "Ir para o login") já foram conferidos antes; o fluxo completo só pode ser testado se a opção for ligada. Uma primeira tentativa de cadastro voltou 422 antes da que deu certo (motivo não visto; costuma ser senha curta ou e-mail já cadastrado).

### 2) Avisos de upgrade

| Plano da conta | Recurso | Resultado |
|---|---|---|
| Teste grátis (Intermediário, 14 dias) | — | Conta nova começa em `pro`/`trialing` até 19/12; nada bloqueado. |
| Free | Compartilhar link de agendamento | ✅ "Link de agendamento online · Disponível no plano Intermediário · a partir de R$ 19,90/mês · ou R$ 199,00/ano · Assinar o Intermediário / Agora não" (Ajustes mostra o selo "Intermediário" na linha). |
| Free | Retorno de clientes | ✅ "Retorno de clientes … Disponível no plano Intermediário" com os mesmos botões. |
| Free | Pacotes (Financeiro › Vender pacote) | ✅ "Pacotes pré-pagos … Disponível no plano Intermediário". |
| Free | Exportar em Clientes e Financeiro | ✅ "Relatórios em PDF e planilha … Disponível no plano Intermediário · Assinar o Intermediário" (não mais "Em breve no plano Empresarial"). |
| Free | Cor personalizada | ✅ "Cor personalizada … Disponível no plano Intermediário". |
| Free | Paletas de cores | ✅ "Paletas de cores … Disponível no plano Básico · a partir de R$ 9,90/mês · Assinar o Básico". |
| Free | "Assinar o Intermediário" no aviso | ✅ Abre a tela de planos: "Plano Free", "Assinar o Básico", "Assinar o Intermediário" e Empresarial "Em breve" (desabilitado); Intermediário lista "Clientes e financeiro em planilha e PDF" e o Empresarial não lista relatórios. |
| Básico | Exportar, Pacotes, Cor personalizada | ✅ Os três mostram "Disponível no plano Intermediário". |
| Básico | Paletas | ✅ Liberadas, sem aviso. Ajustes mostra "Plano Básico · Assinatura ativa". |

### 3) Carregar e remover os dados de exemplo (conta em teste grátis)

| Item | Resultado |
|---|---|
| Carregar | ✅ "Carregar dados de exemplo?" → "Pronto! Os dados de exemplo foram adicionados.": 12 clientes (`is_example`), 17 atendimentos, 13 transações, 3 folgas e taxas típicas de maquininha (crédito 4,99%, débito 1,99%). |
| Anotações | ✅ As 12 servem para qualquer estúdio (ex.: Juliana "Prefere horários pela manhã. Pele sensível: avisar antes de usar produto novo.", Camila "Alergia a produtos com fragrância forte.", Renata "Alérgica a látex."; Gabriela e Tatiane sem anotação). Nenhuma cita unha, cílios ou henna. A ficha mostra a anotação em "Anotações técnicas". |
| Agenda e Financeiro | ✅ A grade da semana mostra os atendimentos de exemplo; o Financeiro de dezembro mostra faturamento R$ 545,00, despesas R$ 184,50, lucro líquido R$ 351,82 e as transações. |
| Remover | ✅ "Remover dados de exemplo (12 clientes)" → aviso "Exemplos removidos · 12 clientes e 17 atendimentos de exemplo saíram da conta." Clientes, atendimentos, transações e folgas voltaram a 0, confirmado depois do F5; a linha "Remover dados de exemplo" some. |

Observação (baixa): as despesas de exemplo ainda são de unhas/cílios ("Fios para cílios 0.07", "Lixas, palitos e toucas", "Kit esmaltes em gel (12 cores)"; só "Aluguel da sala" é genérica). Sugestão: trocar por itens genéricos (ex.: "Produtos de higienização", "Descartáveis", "Material de escritório").

## Reteste: despesas de exemplo genéricas (commit 381fe5b) · 05/12/2026

Web de produção (`__common-4b7f56f0…`). Atende à observação baixa das despesas de exemplo no teste com conta nova.

| Item | Resultado |
|---|---|
| Textos novos no código publicado | ✅ "Reposição de produtos", "Toalhas, luvas e descartáveis", "Materiais de trabalho" e "Aluguel da sala" estão no `__common`. |
| Textos antigos | ✅ "Fios para cílios", "Lixas, palitos e toucas" e "Kit esmaltes em gel" não aparecem mais. |
| Na tela (carregar exemplos → Financeiro → remover) | Não necessário agora (decisão do usuário): basta a conferência no código publicado. O fluxo de carregar e remover já passou no teste com conta nova de 05/12. |

## Reteste: "+N" para serviços que não cabem na grade da semana (commit 0e1e7c3) · 05/12/2026

Web de produção (`entry-09dabb96…`), conta de teste. Atende à observação baixa do teste de 65d8581. Criei 3 serviços temporários ("QA Hidratação capilar" 15 min, "QA Escova modelada" 15 min, "QA Coloração de raiz" 30 min) e 3 agendamentos da cliente fictícia "QA Telefone Colado": 1 h com 3 serviços (07/12 10:00), 45 min com 2 (07/12 14:00) e 2h15 com Pedicure + QA Manicure + Hidratação (09/12 13:00).

| # | Caso | Resultado |
|---|---|---|
| 1 | 1 h com 3 serviços, 360 px (bloco de 44 px) | ✅ Última linha "Q… +2": o nome encolhe com "…" e o "+2" fica inteiro, em negrito; contagem certa (2 de fora). |
| 2 | O mesmo no desktop (bloco de 175 px) | ✅ "QA Hidratação capilar" inteiro seguido de "+2" em negrito. |
| 3 | 2h15 com 3 serviços | ✅ Os 3 aparecem ("Pedicure", "+ QA Manicure", "+ QA Hidratação capilar"), cortados com "…" a 360 px e inteiros no desktop, sem "+N". |
| 4 | 45 min com 2 serviços | ✅ Como previsto para blocos curtos: só nome e hora, sem linha de serviço. |
| 5 | Rótulo de acessibilidade | ✅ Traz todos os serviços (ex.: "QA Telefone Colado, 10:00, QA Hidratação capilar + QA Escova modelada + QA Coloração de raiz, Pendente"). |

Limpeza: os 3 agendamentos cancelados e os 3 serviços temporários excluídos (ficam só como histórico); contagem de volta a "5 serviços ativos · 3 desativado(s)".

Observação (baixa): no bloco curto (até ~45 min) a grade não indica quantos serviços há; só o leitor de tela e o toque no bloco mostram. Aceitável pelo tamanho; fica registrado.

## Regressão: atendimento em dia passado, valor ajustável, pagamento do pacote e fila de confirmações (commit d2c685f) · 10/12/2026

Web de produção (`entry-71086406…`), conta de teste, cliente fictícia "QA Telefone Colado", serviço "QA Manicure" (R$ 50,00, 1 h). Migração 20261215000000 rodada antes do deploy. Hoje = 10/12.

### 1) Agendar no passado

| Caso | Resultado |
|---|---|
| "Outra data" → 03/12 10:00 | ✅ Aparece "Atendimento já realizado · Esse horário já passou. Diga como foi pago: o atendimento fica concluído e R$ 50,00 entra no Financeiro em 03/12." com Pix/Crédito/Débito/Dinheiro e "Registrar depois". |
| Sem escolher | ✅ A barra mostra "Falta: pagamento" e "Agendar" não salva (dica "Diga como o atendimento foi pago, ou 'Registrar depois'"). |
| Pix | ✅ Aviso "Atendimento registrado", status Concluído, receita R$ 50,00 Pix em 03/12 às 10:00. |
| "Registrar depois" (03/12 14:00) | ✅ "Agendamento salvo", fica Pendente e nada entra no Financeiro. |
| Com pacote que cobre tudo (03/12 16:00) | ✅ O cartão vira "Ao salvar, o atendimento fica concluído e a sessão é descontada do pacote."; salva Concluído, pacote vai a 1 de 4 usadas, nenhuma receita nova. |
| Dias com bloqueio | ✅ 08/12 (folga "Curso de atualização") e 06/12 (domingo fechado) aparecem no calendário, mas sem horários e com o aviso para liberar. |

### 2 e 3) Valor ao agendar e ao editar

| Caso | Resultado |
|---|---|
| Seção "Valor" (sem pacote) | ✅ "Mude se for cobrar diferente do preço dos serviços.", campo com R$ 50,00. |
| R$ 45,00 / R$ 60,00 | ✅ "Preço dos serviços: R$ 50,00 · desconto de R$ 5,00." / "… acréscimo de R$ 10,00." com "Voltar ao preço normal" (volta a R$ 50,00); o total da barra acompanha. |
| Salvo em 11/12 10:00 com R$ 45,00 | ✅ Detalhe "Total R$ 45,00"; agenda do dia "1 atendimento · R$ 45,00 previsto". |
| Editar para R$ 55,00 | ✅ Sem perguntar escopo; depois do F5 o detalhe mostra "Total R$ 55,00" e a agenda "R$ 55,00 previsto". |

### 4) Valor recebido ao concluir

| Caso | Resultado |
|---|---|
| Atendimento passado (03/12 14:00), "Concluir e receber" | ✅ Campo "Valor recebido" com R$ 50,00 e o texto "Entra como receita no Financeiro em 03/12, dia do atendimento."; com R$ 60,00: "Acréscimo de R$ 10,00 sobre o valor do atendimento (R$ 50,00)." Receita R$ 60,00 Pix em 03/12. |
| Atendimento de hoje (16:00, concluído antes da hora) | ✅ "Concluir antes do horário?"; texto "Entra como receita no Financeiro hoje."; com R$ 40,00 "Desconto de R$ 10,00…"; receita R$ 40,00 com a data de hoje. |
| R$ 0 (hoje 17:00) | ✅ "Nada entra no Financeiro."; concluído sem receita. ⚠️ Mesmo com R$ 0 é preciso tocar numa forma de pagamento para concluir. |
| Comprovante | ❌ Ver **BUG-028**: os três mostram "Total pago R$ 50,00". |

### 5 e 6) Pacote: data do pagamento e edição

| Caso | Resultado |
|---|---|
| Venda com "Data do pagamento" | ✅ Seção com Hoje / Ontem / Outra data; no calendário os dias futuros ficam desabilitados. Escolhendo 02/12: "Pacote vendido · R$ 200,00 foi lançado no Financeiro em 02/12." e a receita sai em 02/12. |
| Edição (ficha › pacote) | ✅ Campos "Valor pago", "Forma de pagamento" e "Data do pagamento" ("Ao salvar, a receita do pacote no Financeiro é corrigida."). Mudando para R$ 180,00 / Dinheiro / Ontem: "Pacote atualizado"; depois do F5 o Financeiro tem uma única transação do pacote, R$ 180,00 Dinheiro em 09/12. |
| Excluir o pacote | ✅ "Excluir pacote?" e a receita do pacote sai do Financeiro. |

### 7) Fila de confirmações

| Caso | Resultado |
|---|---|
| Faixa na Agenda | ✅ "1 cliente de amanhã para confirmar" (atendimento pendente de 11/12); some depois que a cliente fica Confirmada. |
| /confirmacoes | ✅ Chips Hoje/Amanhã; "Sexta, 11/12: 1 atendimento. 0 de 1 confirmação enviada."; botão "Enviar" abre `wa.me` com a mensagem e o link `https://bellaflow.expo.app/confirmar/<código>` (interceptado, nada enviado); depois vira "Reenviar" e o contador "1 de 1". |
| Cliente confirmada | ✅ Marca "Confirmado" e o texto "Todas já confirmaram." |
| Hoje | ✅ "Nenhum atendimento para hoje." (os de hoje já estavam concluídos). |
| Ajustes › Comunicação | ✅ "Confirmações e lembrete diário" abre /confirmacoes; na web a seção "Lembrete diário" só tem o texto explicativo. |
| "Sem WhatsApp" e pedidos pelo link pendentes | ⏳ Não testados (não há cliente sem WhatsApp na conta e criar um pedido pelo link exigiria agendar como cliente). |

Limpeza: as 4 conclusões desfeitas ("Desfazer a conclusão?", receitas saem), os 6 agendamentos de teste cancelados e o pacote excluído; nenhuma transação nova ficou no Financeiro.

Observações (baixa):
- Com "Registrar depois" marcado, o cartão "Atendimento já realizado" continua dizendo "Diga como foi pago: o atendimento fica concluído e R$ 50,00 entra no Financeiro".
- No detalhe do atendimento com valor ajustado aparece "QA Manicure R$ 50,00 · Total R$ 45,00", sem uma linha "Desconto − R$ 5,00" explicando a diferença.
- Com "Valor recebido" R$ 0, ainda é preciso escolher uma forma de pagamento para concluir.
- "Próximo livre" sugere dias passados ("Ontem às 09:00") quando a data escolhida é passada.

## Reteste: BUG-028, valor recebido no comprovante e no detalhe (commit f371b34) · 10/12/2026

Web de produção (`entry-ee82f587…`), conta de teste, cliente fictícia "QA Telefone Colado", "QA Manicure" (R$ 50,00).

| # | Caso | Detalhe | Comprovante (tela) | Texto do WhatsApp |
|---|---|---|---|---|
| 1 | Concluído com R$ 60,00 no Pix (04/12 10:00) | ✅ "Total R$ 50,00 · Recebido R$ 60,00" | ✅ "Total pago R$ 60,00 · Forma de pagamento Pix" | ✅ "💳 *Total pago: R$ 60,00* (Pix)" |
| 2 | Concluído com R$ 0 (04/12 11:00) | ✅ "Recebido · Sem cobrança" | ✅ "Total pago · Sem cobrança", sem linha de forma de pagamento | ✅ "💳 *Sem cobrança*" |
| 3 | Valor combinado R$ 45,00 (11/12, não concluído) | ✅ "Desconto − R$ 5,00" antes de "Total R$ 45,00"; editado para R$ 55,00: "Acréscimo + R$ 5,00 · Total R$ 55,00" | ✅ "Total R$ 45,00" (não concluído: valor devido) | ✅ "💳 *Total: R$ 45,00*" |
| 4a | Concluído com o valor exato (Pix, 04/12 14:00) | ✅ Sem linha "Recebido" | ✅ "Total pago R$ 50,00 · Pix" | ✅ "*Total pago: R$ 50,00* (Pix)" |
| 4b | Sessão de pacote que cobre tudo (04/12 16:00) | ✅ "Crédito do pacote − R$ 50,00 · A receber R$ 0,00" e o cartão do pacote | ✅ "QA Manicure · pacote · Descontado do pacote · Pacote 4x QA Manicure · Restam 3 de 4 sessões", sem total | ✅ "🎟️ *Descontado do pacote* "Pacote 4x QA Manicure"" |

Limpeza: conclusões desfeitas, os 5 agendamentos de teste cancelados e o pacote de teste excluído; nenhuma transação nova ficou no Financeiro.

## Regressão: saldo da cliente, crédito, dívida e pagamentos (commit e9685d1) · 12/12/2026

Web de produção (`entry-07ce83d8…`), conta de teste, cliente fictícia "QA Telefone Colado", "QA Manicure" (R$ 50,00). Migração 20261216000000 rodada antes do deploy. Usei 8 atendimentos no passado (07/12 e 09/12, criados com "Registrar depois") e concluí por "Concluir e receber".

| # | Item | Resultado |
|---|---|---|
| 1 | Guardar crédito (recebido R$ 70) | ✅ "Recebeu R$ 20,00 a mais. O que fazer com essa diferença? · Gorjeta / acréscimo · Guardar como crédito"; guardando: "R$ 20,00 ficam de crédito para a próxima vez. R$ 70,00 entra como receita…". Financeiro com R$ 70,00 Pix em 07/12; ficha "R$ 20,00 de crédito" e extrato "Crédito guardado · 07/12 · Atendimento de 07/12 · + R$ 20,00". |
| 1b | Gorjeta (recebido R$ 60) | ✅ Receita R$ 60,00 e o saldo não muda. |
| 2 | Usar crédito | ✅ Com crédito, aparece "Usar crédito da cliente · Ela tem R$ X de crédito". Cobrindo tudo (crédito R$ 70): "R$ 50,00 pagos com o crédito; sobram R$ 20,00 · Nada entra no Financeiro" e um botão único "Concluir", sem forma de pagamento; concluído sem receita, extrato "Crédito usado − R$ 50,00". Parcial (R$ 20): "R$ 20,00 pagos com o crédito", R$ 30,00 Pix no Financeiro. |
| 3 | Fica devendo | ✅ Recebido R$ 30: "Recebeu R$ 30,00 de R$ 50,00; faltam R$ 20,00 · Desconto / Fica devendo"; R$ 30,00 no Financeiro. Recebido R$ 0: "Nada recebido agora dos R$ 50,00", botão "Concluir", nada no Financeiro. Ficha "Deve R$ 70,00"; ao concluir outro atendimento dela aparece "Esta cliente já deve R$ 70,00 de outros atendimentos." |
| 4 | Detalhe e comprovante | ✅ Detalhe: "Recebido", "Pago com crédito", "Guardado como crédito", "Ficou devendo". Comprovante e texto do WhatsApp: "Pago com crédito: R$ X", "Guardado como crédito: R$ 20,00", "Fica para pagar depois: R$ X". |
| 5 | "+ Registrar pagamento" | ✅ Valor já vem com o que ela deve (R$ 70,00, "Com este pagamento, o saldo fica zerado."); com R$ 80,00: "Depois do pagamento, ela fica com R$ 10,00 de crédito."; "Registrar" só habilita com a forma de pagamento (a data já vem em "Hoje"); no calendário o futuro fica desabilitado. Com 11/12 + Pix: "Pagamento registrado · R$ 80,00 entrou no Financeiro. Ficou R$ 10,00 de crédito.", receita "Pagamento — QA Telefone Colado" em 11/12, extrato "Pagamento recebido · Recebido fora de um atendimento". A lixeira ("Apagar pagamento? … sai do saldo da cliente e do Financeiro") tira dos dois. "Ver todos (N)" aparece com mais de 4 movimentos. |
| 6 | Financeiro | ✅ Cartão "A receber de clientes / Créditos de clientes" só com saldo (sumiu no fim, com saldo zerado); toque abre "Saldo das clientes · Quem deve e quem tem crédito…", e a cliente abre a ficha. |
| 7 | Desfazer | ✅ Voltar para Pendente apaga a receita e o crédito, a dívida e o uso de crédito daquele atendimento; desfazendo todos, o saldo voltou a zero. |
| 8 | Sem internet | ⏳ Não testável neste navegador: simular `navigator.onLine = false` não basta (o NetInfo da web também testa a conexão de verdade), e o pagamento foi registrado normalmente (apagado em seguida). Testar no celular em modo avião. |

Limpeza: todas as conclusões desfeitas, os pagamentos apagados e os 8 atendimentos cancelados; saldo da cliente vazio e nenhuma transação nova no Financeiro.

Observações (baixa):
- Comprovante e texto do WhatsApp com crédito cobrindo tudo, ou com dívida de tudo, dizem "Total pago: R$ 0,00" seguido de "Pago com crédito: R$ 50,00" / "Fica para pagar depois: R$ 50,00". Para a cliente, "Total pago R$ 0,00" confunde; sugestão: "Pago com crédito" como linha principal, ou "Nada pago agora" (como o "Sem cobrança" do BUG-028).
- Desfazer a conclusão de um atendimento que guardou crédito já usado em outro transforma esse uso em dívida (o saldo foi de −R$ 70 para −R$ 90). O resultado faz sentido, mas a pergunta "Desfazer a conclusão?" só fala da receita; sugestão: avisar quando houver crédito guardado ou usado.
- "Forma de pagamento: Crédito" (cartão de crédito) e "Guardar como crédito" / "Usar crédito da cliente" usam a mesma palavra na mesma tela; sugestão: "Cartão de crédito" ou "Saldo da cliente".
- A data do "Registrar pagamento" já vem como "Hoje"; ela não chega a ser obrigatória na prática.
- O histórico da ficha mostra datas sem ano ("19/11"), e sessões de 2027 aparecem antes das de dezembro de 2026, o que parece fora de ordem.

## E-mails de login no endereço novo: nova senha e confirmação de cadastro · 12/12/2026

Web de produção (`bellaflow.expo.app`, `entry-07ce83d8…` nos testes 1–3; `entry-5fb7b7a4…` no reteste 4). Navegador do Playwright (sem login) para as páginas públicas; painel do Supabase para a configuração e os logs. Nenhuma senha foi digitada pelo Claude: o cadastro foi feito pelo usuário.

### 1) Configuração do Supabase (Authentication)

| Item | Resultado |
|---|---|
| Site URL | ✅ `https://bellaflow.expo.app` |
| Redirect URLs | ✅ Só `https://bellaflow.expo.app/**`. A entrada antiga `https://projeto-app-beleza.expo.app/redefinir-senha` foi removida (com autorização do usuário). |
| Modelos de e-mail | ✅ "Reset password" (`{{ .SiteURL }}/redefinir-senha?token_hash=…&type=recovery`) e "Confirm sign up" (`{{ .SiteURL }}/confirmar-email?token_hash=…&type=email`) em português, com "Bellaflow"; nenhum endereço escrito à mão nem "Esmero". "Change email address" usa `{{ .ConfirmationURL }}`. Convite, código e avisos de segurança continuam no texto padrão (o app não usa). |
| Endereço antigo `projeto-app-beleza.expo.app` | ⚠️ Ainda responde, com a versão de 04/12 (não recebe mais atualizações). |

### 2) E-mail de nova senha (conta do usuário)

| # | Passo | Resultado |
|---|---|---|
| 1 | Login › "Esqueci minha senha" › e-mail | ✅ "Se existir uma conta com …, você vai receber um e-mail…"; `auth/v1/recover?redirect_to=https://bellaflow.expo.app/redefinir-senha` 200; log do Supabase `user_recovery_requested` (status 200). |
| 2 | E-mail recebido (Gmail, conferido pelo usuário) | ✅ Assunto "Bellaflow: crie uma nova senha", botão "Criar nova senha" e link em texto `https://bellaflow.expo.app/redefinir-senha?token_hash=…&type=recovery` (nada de supabase.co). |
| 3 | Abrir o link | ✅ `auth/v1/verify` 200 e "Crie uma nova senha"; o `token_hash` some da barra. A senha não foi trocada. |
| 4 | Abrir o mesmo link de novo | ✅ `auth/v1/verify` 403 e "Link inválido ou expirado" com "Ir para o login". |

### 3) E-mail de confirmação de cadastro (conta nova descartável)

O "Confirm email" (Sign In / Providers) estava desligado por decisão do usuário (05/12). Com autorização, foi **ligado só para o teste e desligado em seguida** (conferido recarregando o painel nas duas vezes).

| # | Passo | Resultado |
|---|---|---|
| 1 | Criar conta (feito pelo usuário, e-mail Hotmail) | ✅ E-mail recebido: "Confirme seu e-mail · Que bom ter você no Bellaflow!", botão "Confirmar e-mail" e link `https://bellaflow.expo.app/confirmar-email?token_hash=…&type=email`. |
| 2 | Abrir o link | ✅ `auth/v1/verify` 200, "E-mail confirmado! Sua conta está ativa…" e `auth/v1/logout?scope=local` 204 (a página encerra a sessão do link). |
| 3 | Abrir o mesmo link de novo | ✅ `auth/v1/verify` 403 e "Link inválido ou expirado" com "Ir para o login". |
| 4 | Link inválido / sem parâmetros | ✅ `/confirmar-email?token_hash=x&type=email` → 403 e "Link inválido ou expirado"; sem parâmetros, a mesma tela sem chamar o servidor. |
| 5 | Trocar e-mail | — Não se aplica: o app não tem a opção (só o modelo existe no Supabase). |

Limpeza: a conta descartável (Hotmail) foi excluída pelo usuário na tela (Ajustes › Dados do estúdio › Excluir minha conta); conferido no painel do Supabase (Users, busca "hotmail": 0 usuários).

Observações:
- **Corrigido (commit 040d7ab, publicado):** no passo 3.2 o console mostrava 13 erros 401. O app começava a carregar os dados da conta com a sessão aberta pelo link, e a página a encerrava no meio da carga. Agora o carregamento ignora a sessão em `/confirmar-email` e `/redefinir-senha`. Reteste com uma sessão falsa no navegador (sem conta real): antes, `/termos` gera 15 erros 401; depois, `/confirmar-email` e `/redefinir-senha` não fazem nenhuma requisição ao Supabase nem mostram erro (local e na produção `entry-5fb7b7a4…`); `/` continua carregando os dados. O fluxo completo com link real não foi refeito nesta versão.
- (baixa) No Hotmail/Outlook, o botão "Confirmar e-mail" aparece como uma faixa de texto, sem o formato de botão (o Outlook ignora parte do estilo). O link funciona.
  **Corrigido (commit e409ce2):** nos três modelos (nova senha, confirmar cadastro, trocar e-mail) o botão virou uma célula de tabela com a cor e o espaçamento; colados no Supabase e conferidos depois de recarregar o painel (iguais ao commit, assuntos sem mudança). **Reteste no Outlook (12/12, 11:09):** e-mail de nova senha para uma conta Outlook do usuário (`/recover` 200, link não usado, senha não trocada): "Criar nova senha" aparece como botão, com espaço em volta e cantos retos (o Outlook não arredonda). Remetente `nao-responda@avisos.bellaflow.dev.br`.
- (ambiente) O navegador do Playwright guarda o login entre um teste e outro: a sessão aberta pelo link de nova senha ainda estava salva no teste da confirmação. Limpar o `localStorage` antes de cada teste.

## Reteste: ajustes do saldo da cliente (commit 96715e9) · 12/12/2026

Web de produção (`entry-5fb7b7a4…`), conta de teste, cliente fictícia "QA Telefone Colado", "QA Manicure" (R$ 50,00). Quatro atendimentos em 07/12 concluídos por "Concluir e receber": R$ 70 guardando R$ 20 de crédito; usando esse crédito (R$ 30 Pix); R$ 30 ficando devendo R$ 20; e R$ 50 exato.

| # | Item | Resultado |
|---|---|---|
| 1 | Comprovante "Pago agora" | ✅ Crédito guardado: "Pago agora R$ 70,00 · Pix · Guardado como crédito R$ 20,00". Crédito usado: "Pago agora R$ 30,00 · Pix · Pago com crédito R$ 20,00". Pendente: "Pago agora R$ 30,00 · Pix · Fica para pagar depois R$ 20,00". Valor exato: continua "Total pago R$ 50,00 · Pix". O texto do WhatsApp segue igual ("💳 *Pago agora: R$ 30,00* (Pix)" / "💳 *Total pago: R$ 50,00* (Pix)"). |
| 2 | Mensagem de "Desfazer a conclusão?" | ✅ Com o saldo em −R$ 20,00: no que guardou crédito, "A cliente passa a dever R$ 40,00 (hoje deve R$ 20,00)."; no que usou crédito e no que ficou devendo, "O saldo da cliente fica zerado (hoje deve R$ 20,00)."; no de valor exato, só a frase de antes ("…a receita de R$ 50,00 sai do Financeiro."). Depois de desfazer o que ficou devendo (saldo zerado), o que guardou crédito mostra exatamente "A cliente passa a dever R$ 20,00 (hoje está zerado)." |
| 3 | Ano no histórico da ficha | ✅ Datas de 2027 aparecem com o ano ("19/11/27" … "08/01/27"), as de 2026 continuam sem ("25/12", "26/11"), e a ordem vai da mais nova para a mais antiga. |

Sem mudança, de propósito: o nome "Crédito" da forma de pagamento (cartão) e a data do pagamento já vir em "Hoje".

Limpeza: conclusões desfeitas e os 4 atendimentos cancelados; saldo da cliente vazio e nenhuma transação nova no Financeiro.

## Regressão: pacote a receber e dívidas com data prevista (commit 8ca43d8) · 12/12/2026

Web de produção (`entry-d47cfc10…`), conta de teste, cliente fictícia "QA Telefone Colado". Migração 20261217000000 rodada antes do deploy. Pacotes de 4 sessões de "QA Manicure" (R$ 200,00). Hoje = 12/12.

| # | Item | Resultado |
|---|---|---|
| 1a | Venda "A receber" 3x | ✅ "Como ela vai pagar?": Pago agora / A receber / Pagou uma parte. "Falta receber R$ 200,00"; parcelas De uma vez, 2x…12x; "Receber a 1ª parcela em" Em 7 dias / Em 30 dias / Outra data (calendário com o passado desabilitado). Prévia "1ª · 19/12 R$ 66,68 / 2ª · 19/01 R$ 66,66 / 3ª · 19/02 R$ 66,66" (centavos na 1ª). Rodapé "R$ 200,00 · falta R$ 200,00". Aviso: "Nada foi lançado no Financeiro ainda. Faltam R$ 200,00 para receber em 3 parcelas, a partir de 19/12." Nenhuma receita; 3 itens no saldo. |
| 1b | Venda "Pagou uma parte" | ✅ R$ 0 e R$ 200 (o total) bloqueiam "Vender pacote" (com R$ 200: "Para pagamento completo, escolha 'Pago agora'"). R$ 50 Pix hoje + 2x em 30 dias: "R$ 50,00 foi lançado no Financeiro de hoje. Faltam R$ 150,00 para receber em 2 parcelas, a partir de 11/01."; receita R$ 50 em 12/12; parcelas de R$ 75 em 11/01 e 11/02. |
| 2 | Ficha | ✅ "Deve R$ 350,00 · Próximo: R$ 66,68 em 19/12"; lista com "Receber em dd/mm · Pacote … · 1ª de 3 · R$ X"; tocar abre "Data prevista para receber" (Em 7 dias / Em 30 dias / Outra data) e a data muda na hora. Cartões dos pacotes: "Pago R$ 50,00 · falta R$ 150,00" / "Pago R$ 0,00 · falta R$ 200,00". Com atraso: "R$ 20,00 atrasado desde 10/12" e o item "Atrasado desde 10/12". |
| 3 | Pagamento parcial | ✅ "+ Registrar pagamento" com R$ 100 (devia R$ 350): "Ainda faltam R$ 250,00"; quitou a parcela mais antiga (R$ 66,68) e a sobra ficou na seguinte: "1ª de 2 · pago R$ 33,32 de R$ 75,00 · R$ 41,68". |
| 4 | Tela do pacote | ✅ Seção "A receber" com Preço / Pago / Falta; parcelas "Paga · prevista para 11/01", "Falta R$ 41,68", "Em aberto"; "Toque numa parcela para mudar a data". ❌ "Pago na venda": ver **BUG-029** (muda o preço). Excluir o pacote: aviso "…as parcelas a receber saem do saldo da cliente (os R$ 66,68 já pagos ficam como crédito dela)…"; as 3 parcelas saíram e o valor já pago foi reaplicado na parcela do outro pacote (saldo de −R$ 250 para −R$ 50). |
| 5 | Concluir com "Fica devendo" | ✅ "Receber quando?": Sem data / Em 7 dias / Em 30 dias / Outra data; com Em 7 dias, "R$ 20,00 ficam pendentes na ficha da cliente, para receber em 19/12."; com R$ 0 e "Sem data", botão "Concluir" e o item aparece em "Sem data prevista · Atendimento de 07/12". |
| 6 | Financeiro | ✅ Cartão "A receber de clientes R$ 220,00 · R$ 20,00 atrasado". Lista "A receber": Atrasados ("Desde 10/12 · Atendimento de 07/12"), Esta semana ("Em 19/12"), Mais adiante (parcelas), Sem data prevista. Tocar numa linha abre a ficha e a lista fecha. "Com crédito" não testado (nenhuma cliente com crédito no momento). |
| 7 | Agenda | ✅ "1 pagamento atrasado · R$ 20,00" (atraso criado chamando `set_balance_due_date` com 10/12 pela sessão da conta); tocar abre o Financeiro com a lista aberta; voltar da ficha e trocar de aba não reabrem. |
| 8 | Desfazer "fica devendo" | ✅ A dívida sai ("A cliente passa a dever R$ 200,00 (hoje deve R$ 220,00)"). |
| — | Erros 400 | ✅ Monitor de `fetch` e da Resource Timing ligado durante todo o teste: nenhuma resposta 4xx do app (a única foi uma chamada minha sem id). Num teste anterior (05/12) apareceu `auth/v1/token` 400 (renovação de sessão), que pode ser o que a sessão principal viu. |

Limpeza: pagamento apagado, os 2 pacotes excluídos (receitas da venda saem), conclusões desfeitas e os 2 atendimentos cancelados; saldo da cliente vazio e nenhuma transação nova.

Observações (baixa):
- Dívida "Sem data" é quitada primeiro e aparece no topo da lista, antes de itens com data mais antiga (o pagamento de R$ 100 quitou a dívida sem data e a de 19/12 antes da parcela de 11/01). Se a regra é "pela data prevista", vale definir onde entra o sem data.
- `set_balance_due_date` aceita data passada pela API (só a tela bloqueia).
- Na web, recarregar a página em `/financeiro?receber=…` reabre a lista "A receber" (o parâmetro fica no endereço e na aba).
- Pacote vendido "A receber" mostra na tela do pacote "Pago na venda" com forma e data mesmo sem nada pago na venda.

## Reteste: BUG-029 e notas do pacote a receber (commit 5e418db) · 12/12/2026
Web de produção (https://bellaflow.expo.app, entry-348f5e1a), conta de teste, cliente "QA Telefone Colado". Pacote de teste: 4x QA Manicure, R$ 200,00, "Pagou uma parte" R$ 50,00 Pix + 2 parcelas de R$ 75,00 (11/01 e 11/02).

| # | Item | Resultado |
|---|---|---|
| 1a | BUG-029: pago na venda 50 → 60 | ✅ Aviso "O preço continua R$ 200,00: os R$ 10,00 a mais saem das últimas parcelas." e "Ao salvar, a receita do pacote no Financeiro é corrigida."; salvo: parcelas 75 + 65, cartão "QA Manicure · R$ 200,00 · Pago R$ 60,00 · falta R$ 140,00", "Deve R$ 140,00". |
| 1b | Acima do que falta (210) | ✅ Campo com borda vermelha, "Falta receber só R$ 150,00 deste pacote, então o pago na venda pode ser no máximo R$ 200,00."; "Salvar alterações" desabilitado. Com R$ 200,00 (o limite) o Salvar volta. |
| 1c | Para menos (60 → 40) | ✅ "…os R$ 20,00 a menos entram na última parcela."; parcelas 75 + 85, "Pago R$ 40,00 · falta R$ 160,00". |
| 1d | Parcela que chega a zero (40 → 125) | ✅ A 2ª parcela (85) sumiu; fica só "Receber em 11/01 · R$ 75,00" (sem "1ª de 2"); receita da venda corrigida para R$ 125,00 (uma só transação). |
| 2 | Dívida sem data | ✅ Dívida de R$ 30 "Sem data prevista" (atendimento de 11/12, mais antigo que a parcela): na ficha e na lista "A receber" do Financeiro aparece depois da parcela de 11/01 ("Mais adiante" antes de "Sem data prevista"). Pagamento de R$ 50: quitou a parcela com data ("pago R$ 50,00 de R$ 200,00") e a sem data ficou em R$ 30. |
| 3 | Data prevista no passado | ✅ `set_balance_due_date` com 01/12 → 400 "A data prevista não pode ser no passado"; com data vazia numa parcela → 400 "A parcela precisa de uma data prevista". |
| 4 | Pacote com parcelas e R$ 0 pago na venda | ✅ Com R$ 0,00 a forma e a data do pagamento somem (fica só o aviso de que a diferença entra na última parcela); digitando R$ 10,00 voltam. Salvo com R$ 0: receita da venda removida, parcela única de R$ 200,00; reaberto, a seção "Pago na venda" mostra só o valor. |
| — | F5 em `/pacote/editar` (bug antigo, avisado pela sessão principal) | Não reproduzido: recarregando a tela do pacote, depois de 5 s o nome ("Pacote 4x QA Manicure") e as sessões (4) estavam preenchidos. Pode depender de quanto o cache demora para carregar; não aberto como bug. |

Limpeza: pagamento de R$ 50 e o pagamento errado do BUG-030 apagados, pacote excluído, conclusão do atendimento de 11/12 desfeita e atendimento cancelado. Conferido no banco: nenhuma transação desde 11/12, nenhuma acima de R$ 1.000, saldo da cliente vazio.

Observação (baixa): ao concluir um atendimento de cliente que deve só a parcela do pacote, o aviso diz "Esta cliente já deve R$ 200,00 de outros atendimentos" (a dívida é do pacote, não de atendimentos).

## Reteste: tela do pacote aberta pelo link ou com F5 (commit 9081042) · 12/12/2026
Web de produção (entry-5411275f), conta de teste. Pacote "QA F5 pacote" (3x QA Manicure, R$ 150 Pix) vendido pelo RPC `sell_package_services`, fora da cópia local do app (conferido: não estava no cache). Em seguida, aberto direto `/pacote/editar?id=…` no navegador em que o app já estava aberto.

| Item | Resultado |
|---|---|
| Campos preenchidos | ✅ Em ~0,8 s o formulário aparece com nome "QA F5 pacote", 3 sessões e R$ 150,00 pago na venda (o pacote chega à cópia local logo depois). |
| "Carregando pacote…" | ⚠️ Não aparece: até o pacote chegar a tela mostra "Pacote não encontrado." por ~0,5–0,8 s. O `loading` da store fica falso porque a cópia local já carregou; a busca no servidor que traz o pacote novo corre por trás. Baixa: só um piscar de texto errado. |

Limpeza: pacote excluído pela tela; conferido no banco: pacote apagado, nenhuma transação desde 11/12, saldo da cliente vazio.

Observações (baixa):
- Para o piscar: mostrar "Carregando pacote…" também enquanto a sincronização com o servidor não termina (ou enquanto o id não está na cópia local na primeira busca), e só depois "Pacote não encontrado.".
- Aberta pelo link, a tela não tem para onde voltar: depois de "Excluir pacote" (ou com id inválido) fica "Pacote não encontrado." sem nenhum botão (nem "Voltar"); só pelo navegador. Vale um botão "Voltar" que leve à ficha da cliente ou aos Clientes.

## Reteste: BUG-030, valor selecionado ao tocar e texto da dívida ao concluir (commit 5fac0f2) · 12/12/2026
Web de produção (entry-9b109f94), conta de teste, cliente "QA Telefone Colado". Dívida de teste: pacote "QA BUG-030 pacote" vendido pelo RPC com R$ 0 pago e 1 parcela de R$ 100 (11/01). Celular não testado.

| # | Item | Resultado |
|---|---|---|
| 1 | Registrar pagamento: tocar uma vez e digitar 5000 | ✅ Campo vem "R$ 100,00"; ao tocar fica todo selecionado (seleção 0–9) e vira "R$ 50,00". |
| 2a | Pagamento acima da dívida (R$ 150, deve R$ 100) | ✅ Texto no formulário "Depois do pagamento, ela fica com R$ 50,00 de crédito." e, ao Registrar, a confirmação "Pagamento maior que a dívida — R$ 150,00 é mais do que ela deve (R$ 100,00). Os R$ 50,00 a mais ficam como crédito dela. Registrar mesmo assim?". Cancelar: nada gravado, formulário continua aberto. Confirmar: gravado, ficha "R$ 50,00 de crédito". |
| 2b | Cliente sem dívida (já com R$ 50 de crédito), pagamento de R$ 10 | ✅ Confirmação aparece ("Ela não deve nada…"); cancelado. ⚠️ Texto: "Os R$ 60,00 a mais ficam como crédito dela", mas a mais são R$ 10,00 (R$ 60 é o crédito total depois). Ver observação. |
| 3 | Selecionar ao tocar nos outros campos | ✅ Conferido com toque real (seleção do início ao fim): valor do atendimento (agendar), valor recebido (concluir), valor da despesa (também ao voltar ao campo), preço do serviço, pago na venda (editar pacote), desconto em reais e valor pago agora (novo pacote). Taxa da região e preços do onboarding: só conferidos no código (`selectTextOnFocus`). Nada foi salvo nessas telas. |
| 4a | Concluir com dívida só de parcela | ✅ "Esta cliente já deve R$ 100,00 de parcelas de pacote." |
| 4b | Concluir com dívida de atendimento + parcela | ✅ "Esta cliente já deve R$ 130,00 de atendimentos e parcelas de pacote." |

Limpeza: pagamento de R$ 150 apagado, conclusão desfeita e os 2 atendimentos de 11/12 cancelados, pacote excluído. Conferido no banco: nenhum pacote da cliente, nenhuma transação desde 11/12, saldo vazio, atendimentos cancelados.

Observação (baixa): na confirmação de pagamento para cliente que não deve e já tem crédito, o texto soma o crédito anterior como se fosse "a mais" ("Os R$ 60,00 a mais…" num pagamento de R$ 10,00). Sugestão: "Os R$ 10,00 ficam como crédito dela (ela fica com R$ 60,00 de crédito)."

## Reteste: carregando pelo link, "não encontrado" com Voltar e texto do pagamento como crédito (commit 0cadd98) · 12/12/2026
Web de produção (entry-ccf30f2a), conta de teste, cliente "QA Telefone Colado". As 3 observações baixas dos retestes 9081042 e 5fac0f2.

| # | Item | Resultado |
|---|---|---|
| 1 | Pacote fora da cópia local (vendido pelo RPC), aberto pelo link | ✅ Amostras a cada 100 ms: "Carregando pacote…" e, em ~0,5 s, o formulário preenchido ("QA link pacote", 2 sessões, R$ 0,00). "Pacote não encontrado." não apareceu. |
| 2a | `/pacote/editar?id=<id inválido>` | ✅ "Carregando pacote…" → em ~0,6 s "Pacote não encontrado." com botão "Voltar"; Voltar leva à Agenda (`/`). |
| 2b | `/agendamento/<id inválido>` | ✅ "Carregando agendamento…" → "Agendamento não encontrado." com "Voltar"; Voltar leva à Agenda. |
| 3 | Excluir pacote aberto pelo link | ✅ Depois de "Excluir pacote" o app vai para a Agenda (`/`), em vez de ficar na mensagem. |
| 4a | Pagamento com cliente sem dívida e sem crédito (R$ 50) | ✅ "Pagamento como crédito — Ela não deve nada, então os R$ 50,00 ficam como crédito dela. Registrar mesmo assim?" |
| 4b | Sem dívida e já com R$ 50 de crédito, pagamento de R$ 10 | ✅ "Pagamento como crédito — Ela não deve nada, então os R$ 10,00 ficam como crédito dela (com o que já tem, R$ 60,00). Registrar mesmo assim?"; cancelado, nada gravado. |
| — | Sem internet, item na cópia local | Não testado: na web o app usa o NetInfo e não dá para simular falta de internet pelo navegador. Fica para o teste no celular em modo avião. |

Limpeza: pacote excluído, pagamento de R$ 50 apagado. Conferido no banco: nenhum pacote da cliente, nenhuma transação desde 11/12, saldo vazio.

**Status:** as 3 observações baixas (piscar de "Pacote não encontrado.", tela sem Voltar pelo link e texto do crédito) estão fechadas.

## Reteste: editar cliente, serviço e agendamento pelo link ou com F5 (commit 36b85a9) · 12/12/2026
Web de produção (entry-3f53c204), conta de teste. Cliente "QA Link Cliente", serviços "QA Link Serviço" / "QA Link Serviço 2" e 2 agendamentos em 21/12 criados pelo REST/RPC, fora da cópia local; cada link aberto logo depois de criar (amostras a cada 100 ms). Celular (EAS Update, Ajustes "Versão 1.0.0 · atualizado em …") não testado.

| # | Item | Resultado |
|---|---|---|
| 1a | `/clientes/nova?id=…` | ✅ "Editar cliente · Carregando cliente…" → em ~1 s o formulário com "QA Link Cliente". Ver observação sobre o título no primeiro instante. |
| 1b | `/ajustes/servico?id=…` | ✅ "Editar serviço · Carregando serviço…" → em ~0,5 s "QA Link Serviço 2", R$ 30,00, 30 min. (O primeiro serviço já tinha chegado à cópia local por uma sincronização e abriu direto preenchido.) |
| 1c | `/agendamento/novo?editId=…` | ✅ "Editar agendamento · Carregando agendamento…" → em ~0,4 s o formulário com a cliente, 1 serviço · 30 min e R$ 30,00; botão "Salvar alterações". |
| 2 | Id inválido nas 5 telas | ✅ "Cliente não encontrada.", "Serviço não encontrado.", "Agendamento não encontrado." (editar e detalhe) e "Pacote não encontrado.", todas com "Voltar"; nas 4 em que toquei Voltar (cliente, serviço, editar agendamento, detalhe do agendamento) foi para `/` (o do pacote já tinha sido conferido no 0cadd98). |
| 3 | Novos sem id | ✅ `/clientes/nova` "Nova cliente" vazia; `/ajustes/servico` "Novo serviço" com R$ 0,00; `/agendamento/novo` "Novo agendamento" com a lista de clientes. |

Limpeza: os 2 agendamentos, os 2 serviços e a cliente de teste apagados pelo REST com a sessão da conta; conferido no banco que nenhum sobrou.

Observação (baixa): no link de editar cliente, a primeira amostra (antes de 100 ms) mostrou o título "Nova cliente", sem formulário, e logo trocou para "Editar cliente · Carregando cliente…". Não dá para salvar nesse instante, então não há risco de duplicar; é só o título do cabeçalho que nasce como "Nova" antes de a tela ler o id. Nas telas de serviço e agendamento o título já nasce "Editar …".


## Celular em modo avião (APK preview com o EAS Update de 36b85a9) · 13/12/2026
Teste feito pelo usuário no celular; resultado repassado pela sessão principal. Fecha o item "Sem internet, item na cópia local" que ficou pendente no reteste 0cadd98.

| # | Item | Resultado |
|---|---|---|
| 1 | Registrar pagamento (saldo da cliente) sem internet | ✅ Mostra "Sem conexão". |
| 2 | Data prevista da dívida sem internet | ✅ Mostra "Sem conexão". |
| 3 | Telas de edição abertas sem internet | ✅ Editar agendamento, Editar dados da cliente, Editar pacote e Editar serviço (Ajustes > Serviços e preços) abrem preenchidas em poucos segundos, sem ficar em "Carregando…" e sem "não encontrado". |
| 4 | Ao reconectar | ✅ Volta a sincronizar. |
| 5 | Ajustes, rodapé com a versão | ✅ "Versão 1.0.0 · atualizado em 12/12" (conferido pelo usuário em 13/12/2026), condizente com o EAS Update de 36b85a9 publicado em 12/12. |

**Status:** nenhum bug novo. Os testes no celular que estavam pendentes (modo avião e versão em Ajustes) estão concluídos.


## Empresarial fase 1: equipe de profissionais (commit 725817a) · 13/12/2026
Web de produção (entry-8676a9f5). Conta "Teste 2" (Empresarial, ativa) para os casos 1 e 3 a 9; conta "QA Estúdio" (Pro) para o caso 2. Profissionais de teste "QA Ana" (todos os serviços, azul) e "QA Bia" (só Manicure, laranja) e cliente "QA Equipe Cliente" criadas para o teste. Celular (EAS Update) não testado nesta rodada.

| # | Caso | Resultado |
|---|---|---|
| 9 | Sem equipe (Empresarial, nenhuma profissional) | ✅ Agenda sem filtros e formulário sem a seção "Profissional". Depois de apagar as profissionais de teste, os filtros somem de novo (após a sincronização). |
| 1a | Ajustes > Equipe | ✅ Titular "Bruno · Titular · dona da conta"; "Nenhuma profissional cadastrada ainda."; "Adicionar profissional" cria com nome, cor e serviços ("Todos os serviços" grava sem lista; "Manicure" grava só esse serviço). |
| 1b | Desativar e reativar | ✅ Desativar pede confirmação: "Desativar QA Ana? QA Ana tem 2 atendimentos marcados. Eles continuam na agenda dela, mas ela deixa de aparecer para novos agendamentos." Cancelar mantém ativa; confirmar mostra "Desativada". No editar de um atendimento dela aparece "QA Ana · Desativada"; o banco recusa novo agendamento com ela ("Profissional não encontrada ou desativada"). Reativar volta a "Todos os serviços" sem pedir confirmação. |
| 2 | Conta Pro (QA Estúdio) | ✅ Linha "Equipe" com a etiqueta "Empresarial"; ao tocar abre "Em breve no plano Empresarial · Estamos preparando este plano. Avisaremos quando chegar." sem opção de assinar. Abrindo `/ajustes/equipe` pelo link, "Adicionar profissional" mostra o mesmo aviso; cadastrar pelo REST é recusado (`PLAN_LIMIT:multiProfessional`). |
| 3a | Novo agendamento: seção "Profissional" | ✅ "Bruno (você)", "QA Ana", "QA Bia". Com a QA Ana às 08:30 de 16/12, os horários 08:00 a 09:30 aparecem "ocupado" só para ela; para você e para a QA Bia continuam livres. |
| 3b | Profissional com serviços limitados | ⚠️ Com Pedicure marcado, o chip da QA Bia mostra "Não faz este serviço", mas dá para agendar com ela. Ver BUG-031. |
| 4a | Filtros da Agenda | ✅ Todas / Bruno (você) / QA Ana / QA Bia com o ponto da cor. Filtro na QA Ana: "1 atendimento · R$ 35,00", só o dela. Fica salvo ao recarregar a página. |
| 4b | Em "Todas", mesmo horário | ✅ Dia e Semana: os dois atendimentos das 08:30 ficam lado a lado, cada um com o ponto da cor. Ver observação sobre o nome. |
| 4c | Filtro numa profissional + "+" / toque no horário vazio | ✅ Os dois abrem o formulário com `pro=<id>` e a QA Ana já escolhida. |
| 5 | Banco | ✅ 08:30 da titular e 08:30 da QA Ana no mesmo dia: aceito. 08:45 da QA Ana por cima do dela: recusado (`appointments_no_overlap_professional`). No formulário, o horário ocupado aparece como "ocupado". |
| 6 | Editar agendamento | ✅ Trocar QA Ana → QA Bia salva (conferido no banco). Trocar para "você" num horário em que você já tem atendimento: o horário aparece "ocupado" e pede outro. Na série semanal de 4 sessões, trocar a profissional pergunta "Alterar apenas este / Alterar este e os próximos / Alterar todos da série"; "este e os próximos" mudou as 3 últimas e manteve a primeira. |
| 7 | Tela do agendamento | ✅ Linha "Profissional · QA Ana". |
| 8 | Série e offline | ✅ Série semanal de 4 sessões criada pelo app com a QA Ana: as 4 com ela. `extend_into_series` e `create_offline_appointment` (chamados direto) gravam a profissional; no app, o envio offline manda `professional_id` (conferido no código). Sem internet de verdade não dá para simular na web. |

Limpeza: os 9 agendamentos de teste, as 2 profissionais e a cliente de teste apagados pelo REST; conferido no banco: nenhuma profissional, nenhum agendamento ou transação criados hoje, só a cliente que já existia. Na QA Estúdio nada foi gravado. Filtro da Agenda voltou para "Todas" e visão Dia.

Observações (baixas):
- Em "Todas", quando dois atendimentos curtos ficam lado a lado, cada cartão mostra só o ponto da cor, sem o nome de quem atende (o nome está só no texto de acessibilidade "com QA Ana"). No cartão sozinho, mais alto, o nome aparece.
- No Novo agendamento, trocar de profissional limpa o horário escolhido mesmo quando ele continua livre para a nova profissional (é de propósito no código; só é um toque a mais).
- O bloco "Deslocamento · 30 min" de um atendimento a domicílio ocupa a largura toda do dia, inclusive embaixo do cartão da outra profissional.


## Empresarial fase 2: horário e folgas por profissional, link com "Com quem?" (commit 2cea276) · 13/12/2026
Web de produção (entry-58f4d671). Conta "Teste 2" (Empresarial, atende a domicílio: Centro seg/sex, Itagua ter) para os casos 1 a 10; conta "QA Estúdio" (Pro, sem equipe) para o caso 11. Profissionais de teste "QA Ana" (todos os serviços, horário próprio com segunda fechada) e "QA Bia" (só Manicure, horário do estúdio), cliente "QA Equipe Cliente". As reservas pelo link usaram nomes "QA Link …" e WhatsApp fictício.

| # | Caso | Resultado |
|---|---|---|
| 1 | Horário de funcionamento com equipe | ✅ "De quem": "Estúdio · Bruno (você)", "QA Ana", "QA Bia". Na QA Ana, "Horário próprio" desligado = "QA Ana segue o horário do estúdio."; ligado = "QA Ana tem um expediente só dela." com os 7 dias. Fechei a segunda e salvei: no banco `hours` da Ana com segunda fechada; a Bia continua sem horário próprio. Equipe: "QA Ana · Todos os serviços · horário próprio", "QA Bia · Manicure · horário do estúdio". |
| 2 | Folgas | ✅ Na QA Ana, folga de 16/12 sem "Para quem" e gravada só para ela. No Estúdio, "Para quem: Todo o estúdio / Só Bruno (você)"; folga de 17/12 "Só você" gravada como só da titular. A lista do Estúdio mostra "Folga · 17/12 · Bruno (você)" e "… 19/12 · Todo o estúdio"; a folga da Ana não aparece nessa lista. |
| 3 | Agenda › Bloquear | ✅ "Para quem: Todo o estúdio / Bruno (você) / QA Ana / QA Bia". Com a Agenda filtrada na QA Bia, o Bloquear abre com a QA Bia escolhida (`para=<id>`) e o dia aberto; bloqueio de 15/12 14:00–15:00 gravado só para ela. |
| 4 | Agenda filtrada | ✅ QA Ana na segunda 14/12: "QA Ana não trabalha neste dia"; no filtro Bruno (você) a segunda é normal. Folga da Ana (16/12) só no filtro dela; no seu e em "Todas" o dia fica livre. Sua folga (17/12) só no seu filtro. Folga do estúdio todo (19/12) aparece em todos os filtros. O bloqueio da Bia (15/12) só no filtro dela. |
| 5 | Novo agendamento | ✅ QA Ana na segunda: "QA Ana não trabalha segunda. Para atender mesmo assim, libere os horários." e "Próximo livre: Ter, 15 de dezembro às 08:00". Ana em 16/12: "16/12 está marcado como "Folga"". Você em 17/12: mesma mensagem da sua folga. QA Bia em 15/12: 13:00–14:45 "ocupado" pelo bloqueio dela (com o deslocamento). |
| 6 | BUG-031 | ✅ Com a QA Bia escolhida, marcar Pedicure tira a seleção dela, volta para você e mostra "QA Bia não faz este serviço · O atendimento ficou com Bruno. Escolha outra profissional se quiser." Tocar na QA Bia depois não a seleciona. Banco: inserir Pedicure num atendimento da Bia é recusado ("Essa profissional não faz o serviço Pedicure"), e `create_appointment` com Bia + Pedicure também. Série sem fim da QA Ana com Pedicure: depois de limitar a Ana a Manicure, `continue_series` ainda criou a sessão seguinte com ela. |
| 7 | Obs. (b) horário ao trocar | ✅ 18/12 10:00 escolhido com a QA Ana; trocar para você mantém "Das 10:00 às 10:45"; trocar para a QA Bia (ocupada às 10:00) limpa o horário ("Falta: horário"). |
| 8 | Obs. (a) e (c) | ✅ Em "Todas", três cartões curtos lado a lado às 10:00 mostram a inicial de quem atende num círculo da cor dela ("Q" laranja, "Q" azul, "B" verde); a faixa de deslocamento aparece só na coluna do atendimento a domicílio, com "30 min". |
| 9 | "Você recebe agendamentos pelo link" | ✅ Desligado: "Titular · não recebe pelo link"; `public_studio` passa a listar só QA Ana e QA Bia; no link, "Com quem?" fica sem "Bruno"; `create_public_booking` com `'owner'` é recusado ("Essa profissional não está disponível. Escolha outra."). Religado no fim (conferido no banco). |
| 10 | Link público `/agendar/teste-2` | ✅ Na etapa de data: "Com quem? Sem preferência / Bruno / QA Ana / QA Bia" (com Manicure); com Manicure + Pedicure só "Sem preferência / QA Ana" (titular desligada no momento) e a Bia some. Calendário de dezembro em Centro: QA Ana só 18 e 25 (sextas, porque ela não trabalha segunda); os outros 14, 18, 21, 25, 28. Horários de 18/12 conferem com a agenda de cada uma (Ana sem 15:00–16:45 por causa da série dela). Reserva "Sem preferência" às 10:45 pela tela: "Pedido de horário enviado! … Com Bruno"; no banco sem profissional (titular). Pelo RPC: "any" às 10:45 com você ocupado → "QA Bia"; QA Ana às 08:00 → "QA Ana" e `professional_id` dela; "any" às 10:00 com as três ocupadas → "Esse horário acabou de ser ocupado"; QA Ana numa segunda → "Horário fora do expediente". |
| 11 | Sem equipe (QA Estúdio, Pro) | ✅ Horários sem "De quem"; Bloquear sem "Para quem"; Agenda sem filtros; link `/agendar/qa-estudio` vai da escolha do local direto para o calendário, sem "Com quem?". |
| 12 | Celular (EAS Update) | ✅ Feito pelo usuário em 13/12/2026: rodapé de Ajustes "Versão 1.0.0 · atualizado em 13/12"; Equipe com "Titular · recebe agendamentos pelo link" e o interruptor; com a profissional "QA Celular" cadastrada, Horário de funcionamento mostra "De quem" e "Horário próprio", Bloquear mostra "Para quem" e o link mostra "Com quem?". A "QA Celular" foi desativada pelo usuário e apagada pelo REST; conferido que não ficou profissional, agendamento novo nem folga. |

Limpeza: apagados pelo REST os agendamentos das clientes de teste (58, porque o app estende sozinho a série sem fim da QA Ana), as 4 folgas/bloqueios, as 2 profissionais e as 4 clientes de teste (a "QA Equipe Cliente" e as 3 criadas pelo link). Conferido no banco: sobraram só os 2 agendamentos de novembro e a cliente que já existia; nenhuma profissional, folga ou transação nova; "Você recebe agendamentos pelo link" ligado.

Observação (baixa): a inicial no cartão é a primeira letra do nome; duas profissionais com a mesma inicial (no teste, "QA Ana" e "QA Bia") só se distinguem pela cor do círculo.


## Empresarial fase 3: comissão por profissional e cartão Equipe no Financeiro (commit 5f4c318) · 13/12/2026
Web de produção (entry-52386ea4), conta "Teste 2" (Empresarial). Profissionais de teste "QA Ana" (37,5%, horário próprio com segunda fechada), "QA Bia" (sem comissão) e "QA Cris" (desativada, sem movimento); cliente "QA Comissao Cliente". Os atendimentos de teste foram criados pelo REST já com o status certo (sem passar pela tela de concluir), por isso o Faturamento do mês fica em R$ 0,00 no teste.

| # | Caso | Resultado |
|---|---|---|
| 1 | Campo Comissão | ✅ Nova profissional tem "Comissão · Porcentagem %". "150" mostra "Use um número de 0 a 100." e o Salvar fica desativado. "37,5" salva e grava `commission_percent = 37.5`; ao editar, o campo volta com "37,5". |
| 2 | Editar não apaga o horário próprio | ✅ Com o horário próprio da QA Ana ligado (segunda fechada), troquei a cor e salvei: `hours` continua com a segunda fechada, `commission_percent` continua 37,5 e a Equipe mostra "horário próprio". |
| 3 | Cartão "Equipe no mês" | ✅ Dezembro: "Bruno (você) · R$ 70,00 · 1 atendimento concluído"; "QA Ana · R$ 150,00 · 2 atendimentos concluídos · comissão 37,5% = R$ 56,25 · A pagar R$ 56,25 · Pagar". Os R$ 150 são R$ 120 com R$ 20 de deslocamento (conta R$ 100) + R$ 50; o atendimento confirmado de R$ 80 não conta. "Hoje" e "Esta semana" mudam o título ("Equipe hoje", "Equipe na semana") e zeram, porque os atendimentos são de 10 a 12/12. Novembro: QA Ana R$ 100,00, comissão R$ 37,50. |
| 4 | Pagar | ✅ Em novembro: "Pagar comissão de QA Ana? R$ 37,50 entra como despesa "Comissão · QA Ana" no Financeiro."; depois "Comissão registrada"; a despesa entra em 30/11 23:59, categoria Comissão, `professional_id` da Ana; Despesas no mês vão de R$ 10,00 para R$ 47,50 e o Lucro para −R$ 47,50; a linha fica "Pago R$ 37,50 · Tudo pago". Excluir pela lixeira ("Excluir despesa? "Comissão · QA Ana" (R$ 37,50) sai do Financeiro.") volta "A pagar R$ 37,50". Em dezembro o pagamento de R$ 56,25 entra com a data de hoje e a linha fica "Tudo pago". |
| 5 | Sem comissão e desativada | ✅ QA Bia: "1 atendimento concluído · sem comissão cadastrada", sem botão Pagar. Com a QA Bia desativada, ela continua em dezembro (tem atendimento) e some de novembro (sem movimento); a QA Cris (desativada, sem movimento) não aparece em nenhum mês. |
| 6 | Sem equipe | ✅ Na própria Teste 2, depois de apagar as profissionais, o Financeiro volta sem o cartão Equipe. Na conta QA Estúdio (Pro), conferido pelo usuário (captura de tela): Financeiro de dezembro com Faturamento, Despesas, Lucro líquido real, Atendimentos pagos e Transações, sem o cartão Equipe. |
| 7 | Banco | ✅ Receita com `professional_id` é recusada (`transactions_professional_only_expense`). Despesa com `professional_id` que não é da conta é recusada (`transactions_professional_same_owner`; testado com um id inexistente, que cai na mesma regra). |
| 8 | Celular (EAS Update) | ✅ Feito pelo usuário em 13/12/2026: depois do update, o cartão Equipe aparece no Financeiro e o campo Comissão aparece na tela da profissional. Conferido depois no banco que a Teste 2 ficou sem profissionais. |

Limpeza: apagados pelo REST a despesa de comissão, os 6 atendimentos e a cliente de teste e as 3 profissionais. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente que já existia e a despesa de R$ 10 em Materiais; nenhuma profissional nem folga; "Você recebe agendamentos pelo link" ligado.

Observação (baixa): enquanto nada foi pago no período, a linha mostra só "A pagar" (não aparece "Pago R$ 0,00"); o "Pago" aparece depois do primeiro pagamento.


## Layout de computador e valor ao remarcar (commit 2ed137b) · 14/12/2026
Web de produção, conta "Teste 2" (Empresarial), navegador com 1440 × 900 (e 1000 × 850 para o caso 9). Dados de teste: profissional "QA Ana", clientes "QA Desk Cliente" (aniversário 20/12) e "QA Desk Zeta", 4 atendimentos hoje (a domicílio, taxa R$ 10), 1 pedido pelo link ("QA Desk Link", WhatsApp fictício), folga da Ana amanhã, um bloqueio seu e 3 transações "QA Desk …". Os atalhos de teclado foram testados com eventos de teclado na página (a tecla / da ferramenta do navegador não chega à página); digitar no campo foi com o teclado.

| # | Caso | Resultado |
|---|---|---|
| 1 | Menu lateral e barra de cima | ✅ Menu com a inicial "T" e "Teste 2" (sem "Bellaflow"); itens Hoje, Agenda (com o número de pedidos), Clientes, Financeiro, Equipe, Ajustes; rodapé "Bruno · Plano Empresarial" leva a Planos. A tecla / foca "Buscar cliente por nome ou telefone"; Enter com "Zeta" abre `/clientes?q=Zeta` só com a QA Desk Zeta. A tecla N e o botão "Novo agendamento" abrem o novo agendamento; digitando "Zeta n" na busca, o N não dispara. "Link de agendamento" mostra "Link copiado"; o chip "1 pedido pelo link" leva à Agenda. |
| 2 | Hoje | ✅ "Bom dia, Bruno"; cartões Atendimentos hoje 4, Previsto hoje R$ 225,00, Recebido hoje R$ 0,00, Pedidos pelo link 1; aviso "1 pedido pelo link aguardando você"; lista do dia com horário, cliente, serviço, "com <pessoa>", valor e status. "Equipe agora": "Livre agora · próximo às 10:00"; com um atendimento seu agora, "Atendendo QA Desk Cliente até 08:00"; com folga da Ana hoje, "Folga". Não havia confirmação nem pagamento atrasado para conferir esses avisos. |
| 3 | Agenda | ✅ Em "Todas", uma coluna para você e uma para a QA Ana, cada uma com o número de atendimentos; amanhã a coluna da Ana mostra "Folga"; seu bloqueio aparece só na sua coluna. Clicar num atendimento abre o painel à direita (cliente, status, data, horário, serviço, "Com …", endereço, valor, Abrir atendimento, Editar, Ficha da cliente; WhatsApp só para quem tem telefone); "Ficha da cliente" abre a ficha; Esc fecha. T volta para hoje; ← → mudam de dia ("Amanhã", "Qua, 16 de dezembro"), de semana (13–19 → 20–26) e de mês (Dez → Jan). Arrastar: 10:00 → 11:00 e depois 11:00 → 11:15 (encaixa de 15 em 15) com "Remarcar atendimento? QA Desk Cliente: de 10:00 para 11:00 – 11:45." e "Atendimento remarcado"; o pendente da Ana 10:00 → 09:30 também. Cancelar a confirmação não muda nada. Soltar em cima de outro atendimento da mesma pessoa: "Horário ocupado · QA Desk Zeta já está marcada das 16:30 às 17:15." e não muda. O painel não abre depois de soltar. |
| 4 | Valor ao remarcar | ✅ Arrastando: R$ 45,00 (Manicure + R$ 10 de deslocamento) continuou R$ 45,00; R$ 85,00 (Manicure + Pedicure) continuou R$ 85,00; o pendente de R$ 50,00 continuou R$ 50,00. Na tela estreita, Editar mudando só a hora (11:15 → 10:30) e "Salvar alterações": continua "Total R$ 45,00", no banco também. |
| 5 | Clientes | ✅ Tabela com Nome, WhatsApp, Última visita, Atendimentos, Saldo e Aniversário (QA Desk Cliente "20/12"). Clicar em "Nome ↑" vira "Nome ↓" e inverte a ordem; "Atendimentos ↓" põe primeiro quem tem 1 atendimento concluído. Clicar na linha abre a ficha ao lado com a tabela ainda visível; Esc fecha e o X ("Fechar (Esc)") fecha. Excluir uma cliente pela ficha ("Excluir cliente? QA Desk Apagar será excluída. Não dá para desfazer.") fecha o painel e tira a linha. |
| 6 | Financeiro | ✅ Faturamento, Despesas, Lucro líquido real e Atendimentos pagos numa linha, com "Lançar despesa" ao lado de Exportar e Vender pacote. "Movimento por dia" com entradas e saídas: no mês, dias 1 a 31; na semana, "Dom 13 … Sáb 19". Tabela com Data, Descrição, Cliente, Categoria, Forma e Valor; Todas (3), Entradas (2), Saídas (1); lixeira só na despesa. O cartão "Equipe no mês" aparece com a QA Ana (R$ 35,00, comissão 30%). |
| 7 | Equipe | ✅ "Horários da semana": linhas "Bruno (você)" e "QA Ana · horário do estúdio", colunas Seg a Dom com "08:00–18:00", "pausa 12:00–13:00" e "folga" no domingo; "Clique numa linha para mudar horários e folgas." leva a Horário de funcionamento. |
| 8 | Ajustes e telas internas | ✅ Ajustes em duas colunas (Estúdio e Financeiro à esquerda; Notificações, Comunicação e Conta à direita). Horário de funcionamento centralizado com 960 px. |
| 9 | Tela estreita (1000 px) | ✅ Sem menu lateral nem barra de cima; 4 abas embaixo (Agenda, Clientes, Financeiro, Ajustes), sem "Hoje"; a Agenda volta ao modelo do celular; a tecla N não faz nada. |

Limpeza: apagados pelo REST os 6 atendimentos, as 3 transações, a folga e o bloqueio, a QA Ana e as 3 clientes de teste (a 4ª foi excluída pela ficha). Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno" e a despesa de R$ 10 em Materiais; "Você recebe agendamentos pelo link" ligado.

Observações (baixas):
- (a) Na Equipe, clicar na linha da QA Ana abre Horário de funcionamento com "Estúdio · Bruno (você)" escolhido; é preciso tocar em "QA Ana" de novo.
- (b) No painel do atendimento, o WhatsApp da cliente aparece só com os números, sem a máscara "(11) 9…" usada na ficha e na tabela.
- (c) O botão "1 pedido pelo link" tem o nome de acessibilidade "1 pedidos pelo link aguardando" (plural com 1).
- (d) Na ficha aberta pela tabela, o botão WhatsApp aparece mesmo para cliente sem telefone.
- (e) Celular (canal preview): não testado nesta rodada.


## Correções das observações do layout de computador (commit 5827492) · 14/12/2026
Web de produção, conta "Teste 2", 1440 × 900 (e 375 × 812 para a ficha no modelo do celular). Dados de teste: profissional "QA Ana", cliente "QA Sem Fone" e 2 pedidos pelo link ("QA Link Um" e "QA Link Dois", WhatsApp fictício com DDD 21).

| Obs. | Resultado |
|---|---|
| (a) Grade da Equipe | ✅ Clicar na linha da QA Ana abre `/ajustes/horarios?who=<id>` com "QA Ana" escolhida em "De quem" ("QA Ana segue o horário do estúdio."); a linha "Bruno (você)" abre com "Estúdio · Bruno (você)" escolhido. |
| (b) WhatsApp no painel | ✅ O painel do atendimento mostra o número formatado como na ficha, "(21) 9xxxx-xxxx". |
| (c) Chip de pedidos | ✅ Com 1 pedido: "1 pedido pelo link aguardando"; com 2: "2 pedidos pelo link aguardando". |
| (d) Ficha sem telefone | ✅ No computador, a ficha da "QA Sem Fone" não tem o botão WhatsApp e "Agendar" ocupa a linha toda (404 px); com telefone, WhatsApp e Agendar dividem a linha (198 px cada). No modelo do celular (375 px): sem telefone, "Agendar" com 335 px e sem WhatsApp; com telefone, os dois com 164 px. |

As 4 observações (a) a (d) da seção anterior estão corrigidas. Celular (canal preview): não testado nesta rodada; a ficha foi conferida no navegador com largura de celular.

Limpeza: apagados pelo REST os 2 pedidos, as 3 clientes de teste e a QA Ana. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno" e a despesa de R$ 10 em Materiais.


## Ajustes do layout de computador (commits 8ff512b e 92eab73) · 14/12/2026
Web de produção, conta "Teste 2" (Empresarial) e conta "QA Estúdio" (Intermediário, sem profissional). Larguras 1920 × 1080, 1440 × 900, 1024/1023 e 375 × 812. Dados de teste na Teste 2: profissional "QA Prof Layout" e 1 atendimento hoje às 14:00 com ela.

| # | Caso | Resultado |
|---|---|---|
| 1 | Largura das telas principais | ✅ Em 1920 px, Hoje, Agenda (dia com colunas da equipe e painel do atendimento aberto), Clientes (tabela e ficha ao lado), Financeiro e Ajustes ficam com 1280 px, centralizados na área ao lado do menu (204 px de fundo creme de cada lado). Em 1440 px ocupam a área toda (1208 px), sem nada passando da tela nem texto cortado. Telas internas (Nova profissional, Equipe) continuam com 960 px. |
| 2 | Texto secundário | ✅ Em 1024 px ou mais, `--color-muted` = rgb(87, 83, 78) (subtítulo "1 cadastradas" e demais `text-muted`); em 1023 px e em 375 px, rgb(111, 101, 105). Ícones continuam rgb(111, 101, 105). |
| 3 | Menu lateral, Equipe | ✅ Aparece na Teste 2 (Empresarial); não aparece na QA Estúdio (Intermediário sem profissional). |
| 4 | Ajustes, linha Equipe | ✅ No computador some na Teste 2 (o menu lateral já tem Equipe). Na QA Estúdio continua, com "Empresarial", e abre o aviso "Em breve no plano Empresarial". Em 375 px continua nas duas contas. |
| 5 | Clientes no computador | ✅ "+ Nova cliente" ao lado de Exportar abre `/clientes/nova`. Sem botão flutuante em Todas, Para chamar de volta e Aniversariantes. |
| 6 | Equipe no computador | ✅ "+ Adicionar profissional" no topo, à direita, abre Nova profissional; sem rodapé fixo. Na QA Estúdio, o botão abre o aviso do plano Empresarial. |
| 7 | Bloquear horário | ✅ Em 375 px o botão Bloquear fica fixo embaixo (12 px da borda), e o formulário rola por trás dele; em 1024 px também fica num rodapé fixo. |
| 8 | Abaixo de 1024 px | ✅ Clientes com o botão flutuante (56 px, canto inferior direito) e Equipe com o rodapé fixo "Adicionar profissional", como antes. |

Limpeza: apagados pelo REST o atendimento de teste e a QA Prof Layout. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", nenhuma profissional e a despesa de R$ 10 em Materiais. Na QA Estúdio nada foi criado.

Observação (baixa, a conferir): logo depois da limpeza, a linha Equipe dos Ajustes da Teste 2 (em 375 px) ainda mostrava "2 profissionais", embora o banco não tenha nenhuma; pode ser o cache local antes de atualizar. Não deu para repetir porque a sessão mudou de conta.

Celular (canal preview): não testado nesta rodada.

## Login em duas colunas e tela Hoje nova (commit 70afd84) · 14/12/2026
Web de produção. Login fora da conta em 1440 × 900, 1024 × 768, 768/767 e 375 × 812; tela Hoje na conta "Teste 2" (Empresarial, retorno configurado em 20 dias) em 1440 × 900 e 1024 × 768. Dados de teste: 10 clientes "QA …" (7 com aniversário de 14/12 a 21/12, WhatsApp fictício), 8 atendimentos concluídos no passado (de 20 a 49 dias atrás) e 3 hoje (06:30 concluído, 08:00 pendente já começado, 15:00 confirmado da cliente "Bruno", sem telefone).

| # | Caso | Resultado |
|---|---|---|
| A1 | Duas colunas a partir de 768 px | ✅ Card branco à esquerda (440 px em 1440; 400 px em 1024; 272 px em 768) com "Bem-vinda de volta", abas, campos e botão; à direita o painel na cor escura do tema, com logo, "Sua agenda cheia…" e o cartão de exemplo. Nada passa da tela. |
| A2 | Criar conta e Esqueci minha senha | ✅ A aba Criar conta muda o título para "Crie sua conta" e mostra Nome do estúdio e Seu nome; voltar para Entrar desfaz. "Esqueci minha senha" abre a janela com "Enviar link" e Cancelar. |
| A3 | Entrar | ✅ O usuário entrou na Teste 2 pelo login novo em 1440 px. |
| A4 | Abaixo de 768 px | ✅ Em 767 px e 375 px volta o layout anterior (logo em cima e formulário). A troca acontece ao mudar a largura, sem recarregar. |
| A5 | Leitor de tela | ✅ O painel inteiro (logo, frase e cartão) está dentro de um elemento com `aria-hidden="true"` e não tem nada que receba foco. |
| B1 | Cartões | ✅ Os 4 cartões têm o ícone num círculo de 32 px na cor clara do tema, à direita do rótulo. Com 1 atendimento concluído: "1 concluído". |
| B2 | Duas colunas | ✅ Em 1440 px, atendimentos com cerca de 2/3 da largura (747 px) e coluna lateral com 1/3 (393 px). Em 1024 px nada passa da tela; ver observação (a). |
| B3 | Ações dos atendimentos | ✅ 08:00 pendente já começado (cliente com telefone): WhatsApp, Concluir e receber e Detalhes. 06:30 concluído e 15:00 confirmado ainda não começado (cliente sem telefone): só Detalhes. Detalhes, Concluir e receber e o clique na linha abrem `/agendamento/<id>` do atendimento certo. O WhatsApp abre `wa.me` com "Olá, QA!" sem abrir o atendimento. ❌ A dica ao passar o mouse não aparece: BUG-032. |
| B4 | Coluna lateral | ✅ "Agora" com "Bruno (você) · Livre agora · próximo às 15:00" e "Abrir a agenda do dia", que abre a Agenda de hoje. |
| B5 | Aniversariantes da semana | ✅ "Hoje · 36 anos", "Amanhã · 36 anos", "16/12 · 36 anos", 17/12 e 18/12: no máximo 5, em ordem. Tirando o nascimento das duas primeiras, entram 16/12, 17/12, 18/12 e 20/12 (daqui a 6 dias); 21/12 (daqui a 7) não entra. "Mandar parabéns" abre o WhatsApp com o modelo de aniversário preenchido ("Feliz aniversário, QA! … aqui no Teste 2"). O nome abre a ficha da cliente. Sem aniversários: "Nenhum aniversário nos próximos 7 dias." |
| B6 | Clientes para chamar de volta | ✅ "Ver todas (7)" e as 5 mais antigas ("Há 49 dias · Manicure" até "Há 30 dias · Manicure"); a cliente com o último atendimento há exatamente 20 dias fica de fora e a de 21 dias entra na contagem. O botão abre o WhatsApp com o modelo de reativação ("… Já faz 49 dias desde o seu último manicure …"). "Ver todas" abre Clientes; ver observação (b). Sem nenhuma: "Nenhuma cliente sumida há mais de 20 dias." |

Limpeza: apagados pelo REST os 11 atendimentos e as 10 clientes de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", nenhuma profissional e a despesa de R$ 10 em Materiais. A linha Equipe dos Ajustes voltou a mostrar "Cadastrar".

Observações (baixas):
- (a) Em 1024 px, no atendimento com 3 ações o nome da cliente fica cortado com reticências ("QA Hoje …"), e o rótulo "Atendimentos hoje" quebra em 2 linhas.
- (b) "Ver todas (7)" abre Clientes na aba Todas; seria mais direto abrir já em "Para chamar de volta".
- (c) Em 768 px o card do login fica estreito (272 px, título em 2 linhas) e o painel da direita ocupa mais da metade da tela.
- (d) Ao recarregar, o app mostra por alguns segundos os dados guardados no aparelho (atendimentos e clientes já apagados) antes de atualizar. Isso explica o "2 profissionais" da seção anterior, que já voltou para "Cadastrar".
- (e) Na primeira vez, depois de sair da conta, o login continuou no layout antigo ao alargar para 1440 px. Não se repetiu depois de recarregar nem saindo de novo; provavelmente a aba ainda estava com a versão anterior ao deploy.

Celular (canal preview): não testado nesta rodada.

## Correções do BUG-032 e das observações da tela Hoje e do login (commit df8c3e4) · 14/12/2026
Web de produção, conta "Teste 2" (Empresarial). Larguras 1440, 1280, 1279, 1152, 1024, 1023, 768 e 767 px. Dados de teste: 4 clientes "QA …" (uma com nome comprido e atendimento pendente hoje às 08:00, uma aniversariante de hoje e duas com o último atendimento concluído há 30 e 40 dias). Para ver o login sem pedir nova entrada, a sessão da aba foi guardada e devolvida depois.

| # | Caso | Resultado |
|---|---|---|
| 1 | BUG-032, dica ao passar o mouse | ✅ Os botões têm `title` no DOM: "WhatsApp", "Concluir e receber", "Detalhes", "Mandar parabéns" e "Chamar no WhatsApp". BUG-032 fechado. |
| 2 | (a) Linha do atendimento e cartões abaixo de 1280 px | ✅ Em 1279 e 1024 px a linha mostra só "08:00"; em 1280 e 1440 px, "08:00 – 08:45". Em 1024 px o nome "QA Hoje Fone Nome Comprido" ganha 116 px e corta com reticências só depois de "QA Hoje Fone N…" (antes cortava em "QA Hoje …" com um nome de 12 letras). Os 4 rótulos ficam numa linha só, e o ícone fica ao lado do número. ❌ Em 1024 px o valor "R$ 35,00" do cartão Previsto hoje fica cortado ("R$ 35…"): BUG-033. |
| 3 | (b) Ver todas | ✅ "Ver todas (2)" abre `/clientes?filtro=retorno`, com a aba "Para chamar de volta" escolhida e as 2 clientes. |
| 4 | (c) Login | ✅ Em 1440 e 1024 px, as duas colunas (card de 440 e de 400 px e o painel). Em 1023 e 768 px, só o card de 440 px centralizado, com o logo do Bellaflow acima (fora do `aria-hidden`) e sem o painel. Em 767 px, o layout de celular. |
| 5 | Cadeado num plano sem retorno e aniversários | ⏳ Não testado: precisa de uma conta de teste no Free ou no Básico (o recurso começa no Intermediário). Na Teste 2 as duas listas continuam aparecendo. **Testado em 15/12/2026 no Free: ✅, ver a rodada "Bloqueios do plano Free" no fim do arquivo.** |

Limpeza: apagados pelo REST os 3 atendimentos e as 4 clientes de teste. O atendimento "QA celular" (15/12 às 10:00, R$ 40,00), criado para o teste no celular, também foi apagado: o teste ficou para depois. Conferido no banco: sobraram só os 2 agendamentos de novembro e a cliente "Bruno".

Celular (canal preview): adiado pelo usuário (remarcar sem mudar o valor, ficha sem telefone, Bloquear horário e Clientes/Equipe abaixo de 1024 px).

## Correção do BUG-033 (commit 12ada6d) · 14/12/2026
Web de produção, conta "Teste 2". Dados de teste: 2 atendimentos de hoje da cliente "Bruno" (R$ 35,00 e R$ 1.199,00 com ajuste), para o "Previsto hoje" passar de R$ 35,00 a R$ 1.234,00.

| Largura | Fonte do valor | Espaço do valor | "R$ 1.234,00" | Resultado |
|---|---|---|---|---|
| 1024 px | 22 px | 132 px | 121 px | ✅ inteiro ("R$ 35,00" também, antes de subir o valor) |
| 1152 px | 22 px | 164 px | 121 px | ✅ inteiro |
| 1279 px | 22 px | 196 px | 121 px | ✅ inteiro |
| 1280 px | 24 px | 196 px | 132 px | ✅ inteiro |
| 1440 px | 24 px | 236 px | 132 px | ✅ inteiro |

Cada cartão mostra o ícone em cima, depois o rótulo e depois o valor, com a largura toda do cartão; em 1440 px só mudou a posição do ícone. Nenhum valor com reticências. BUG-033 fechado.

Observação (baixa): em 1024 px sobram 11 px; um valor de 5 dígitos ("R$ 12.345,00", cerca de 132 px a 22 px) ainda cortaria nessa largura.

Limpeza: apagados pelo REST os 2 atendimentos de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno" e a despesa de R$ 10 em Materiais.

## Agenda no computador: Dia, Semana e Mês (commit 36851ab) · 14/12/2026
Web de produção, conta "Teste 2" (só em domicílio, deslocamento de 30 min, pausa das 12 às 13, tema Verde Sálvia), a 1440 e a 1024 px. Dados de teste: 4 clientes (2 com telefone, 1 sem e 1 com série semanal de 2 sessões). Em 15/12: um atendimento confirmado às 09:00, um concluído às 14:00 com recebimento de R$ 35,00 no Pix e um pendente às 16:00 (Nail art, 10 min), mais um bloqueio das 10:30 às 11:00. Hoje: um pendente às 15:00 e um cancelado às 13:00. Para o teste da equipe, uma profissional temporária.

### A) Dia
| # | Item | Resultado |
|---|---|---|
| 1 | Duas colunas | ✅ A 1440 px, a linha do dia tem 775 px e o painel 35% (fixo: não sai do lugar ao rolar a linha do dia). A 1024 px, o painel tem 304 px e não há rolagem lateral nem texto cortado. |
| 2 | Resumo do dia | ✅ Atendimentos, Previsto e "Próximo às". Hoje mostra "Próximo às 15:00", sem o cancelado das 13:00. Hoje às 11:07, os horários livres são "11:15–12:00, 13:00–15:00, 15:50–18:00": o passado sai, a pausa fica de fora e o cancelado não ocupa. "Copiar horários livres" copia "Horários livres hoje: 11:15–12:00, 13:00–15:00, 15:50–18:00." e mostra o aviso "Horários copiados · Cole na conversa com a cliente.". "+ Novo agendamento" e "Bloquear horário" abrem na data do dia (`?date=` de 15/12). No domingo aparece "Dia fora do expediente.". Com equipe e "Todas" aparece "Escolha uma profissional acima…"; filtrando uma pessoa, aparecem os horários dela. ❌ Os horários livres ignoram o deslocamento: BUG-034. |
| 3 | Cartão do atendimento | ✅ O atendimento escolhido ganha uma borda de 2 px na cor do tema. O WhatsApp aparece só com telefone e abre `wa.me/55…`; a cliente sem telefone fica sem o botão. O pagamento mostra "A receber R$ 35,00" e "Recebido R$ 35,00 · Pix". O concluído mostra só "Abrir atendimento" e "Ficha da cliente"; Concluir, Remarcar e Cancelar aparecem só no pendente e no confirmado. "Concluir e receber" abre `?acao=concluir` e, antes do horário, pergunta "Concluir antes do horário?". "Remarcar" abre "Editar agendamento". "Abrir atendimento" e "Ficha da cliente" abrem as telas certas. "Cancelar atendimento" na série abre direto a escolha "apenas este / este e os próximos / todos da série"; "Cancelar apenas este" cancela só a sessão de 16/12, e o "Desfazer" do aviso volta para confirmado (conferido no banco). Esc, o X e trocar de dia voltam ao resumo. A 1024 px o painel rola até "Cancelar atendimento". |
| 4 | Pausa e arrastar | ✅ Linha do dia com listras diagonais e "Pausa" mais escuro. Arrastar o atendimento das 09:00 para as 08:00 pergunta "Remarcar atendimento? … de 09:00 para 08:00 – 08:45" e, ao confirmar, muda o horário e mantém R$ 35,00. ❌ Nas colunas da equipe ("Todas") a pausa fica sem listras: BUG-035. |

### B) Semana
| # | Item | Resultado |
|---|---|---|
| 1 | Horas | ✅ 64 px por hora; rótulos de 12 px, alinhados à direita, em 44 px. |
| 2 | Cartões | ✅ Borda esquerda de 4 px: o confirmado na cor do tema, o concluído em verde e o pendente em âmbar, com fundo claro. "08:00 Nome" em negrito (só o primeiro nome, de propósito). O serviço aparece abaixo nos de 30 min ou mais, com reticências; o Nail art de 10 min (16 px) mostra só a hora e o nome. |
| 3 | Linha de agora | ✅ 2 px, com um ponto de 10 px, só na coluna de hoje. |
| 4 | Cliques | ✅ Um horário vazio abre Novo agendamento com a data e a hora. Na pausa, os horários 12:00–12:45 aparecem em âmbar, e no domingo aparece "Mostrando o dia todo, fora do expediente" (`fora=1`). Um atendimento abre o painel lateral de 340 px. |

Observação (baixa): no tema Verde Sálvia, o confirmado (`rgb(92, 122, 103)`, fundo `rgb(234, 239, 236)`) e o concluído (`rgb(74, 115, 86)`, fundo `rgb(234, 242, 236)`) ficam quase iguais na Semana. No tema rosé a diferença existe; nos temas verdes, só a legenda ajuda a distinguir.

### C) Mês
| # | Item | Resultado |
|---|---|---|
| 1 | Calendário e lista | ✅ Calendário à esquerda e lista do dia à direita, a 1440 e a 1024 px. |
| 2 | Contagem | ✅ "1 atend.", "3 atend." etc. abaixo dos pontos. Com um atendimento temporário em 05/01/2027, o dia na grade de dezembro mostra só o ponto, sem contagem; em janeiro aparece "1 atend.". |
| 3 | Lista do dia | ✅ "3 atendimentos · R$ 78,00 previsto". Cada cartão tem a hora, o nome, o status, os serviços, "até HH:MM", a profissional e o valor, com a borda na cor da pessoa (azul para a profissional temporária). "+ Novo agendamento neste dia" e "Bloquear horário" abrem na data. Clicar num cartão abre os detalhes no lugar da lista; o X e o Esc voltam à lista. |
| 4 | Sem linha do dia | ✅ No computador não há linha do dia abaixo do calendário. |

### D) Abaixo de 1024 px
✅ A 900 px não há resumo nem painel, e clicar num atendimento abre a tela `/agendamento/[id]` sem `?acao=`. A 375 px o Mês continua como antes: linha do dia abaixo do calendário, sem "N atend." e sem rolagem lateral.

Limpeza: apagados pelo REST os 7 atendimentos, o recebimento ligado, o bloqueio, a profissional temporária e as 4 clientes de teste. O atendimento de 05/01 já tinha sido apagado logo depois do teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional e nenhum bloqueio.

## Correções da Agenda (2d64e78) e Financeiro/Clientes no computador (9b0aeaa) · 14/12/2026
Web de produção (entry-56ab8b96), conta "Teste 2" (tema Verde Sálvia, deslocamento de 30 min), a 1440 e a 1024 px. Dados de teste: 2 clientes (uma com telefone, outra sem), 3 atendimentos em 15/12 (09:00 em domicílio, 14:00 no estúdio e 16:00 concluído em domicílio), uma profissional temporária e 7 lançamentos em dezembro: receitas no Pix (ligada ao atendimento), Crédito (com taxa de R$ 2,50), Débito, Dinheiro e uma sem forma; despesas de R$ 15,00 e R$ 25,00.

### A) Reteste da Agenda
| # | Item | Resultado |
|---|---|---|
| 1 | Deslocamento nos horários livres | ✅ Chips "08:00–09:00, 10:15–12:00, 13:00–14:00, 14:45–16:00, 17:15–18:00"; o texto copiado é igual. Marcar às 10:15 foi aceito pelo banco (e apagado em seguida). BUG-034 fechado. |
| 2 | Atendimento no estúdio | ✅ O livre começa às 14:45, logo no fim do atendimento das 14:00; marcar às 14:45 foi aceito. |
| 3 | Pausa com equipe e "Todas" | ✅ As 2 colunas com listras e "Pausa" em `rgb(87, 83, 78)`. BUG-035 fechado. |
| 4 | Cores da Semana | ✅ No Verde Sálvia, o concluído fica azul (`#4A6582`, fundo `#E7EEF5`) e o confirmado na cor do tema. Pelo código (matiz entre 70° e 170°), só o Verde Sálvia entre os 6 temas prontos troca; nos outros o concluído continua verde. |

### B) Financeiro
| # | Item | Resultado |
|---|---|---|
| 1 | Topo | ✅ Exportar e Vender pacote com contorno (fundo branco, borda de 1 px); "+ Lançar despesa" cheio na cor do tema; sem a linha de ações abaixo do título. A 1024 px os 3 cabem à direita. |
| 2 | Cartões | ✅ Os 4 com ícone. Lucro líquido real com borda na cor do tema. Despesas em `#B91C1C` e lucro positivo em `#15803D`. Com a taxa de R$ 2,50, aparece "já sem R$ 2,50 de taxas" e o lucro desconta a taxa. |
| 3 | Gráfico | ✅ Barras de 10 px no mês e 28 px na semana; eixo com R$ 25/50/75/100 e 4 linhas tracejadas. Ao passar o mouse, a caixinha mostra "Seg, 14/12", Entradas R$ 85,00 em verde e Saídas R$ 15,00 em vermelho, à direita; no dia 25 ela abre à esquerda. "Hoje" não mostra o gráfico. ❌ O clique com o mouse fecha a caixinha em vez de fixar: BUG-036. |
| 4 | Tabela | ✅ Os filtros e a busca na mesma linha. A busca acha pela descrição ("esmalte") e pela categoria ("marketing"); o X limpa e volta aos 7; sem resultado aparece "Nada encontrado com essa busca". Valores "+R$" em verde e "−R$" em vermelho. Selos de Pix, Crédito, Débito e Dinheiro com ícone e fundo próprio; sem forma, "—". "Excluir despesa" apagou a despesa de R$ 25,00 (de 7 para 6 lançamentos). A 1024 px a tabela rola para o lado (760 px em 727 px). ❌ A busca pela cliente só acha pelo nome curto: BUG-037. |

Observação (baixa): a 1024 px o texto da busca da tabela aparece cortado ("Buscar cliente ou descriçã").

### C) Clientes
| # | Item | Resultado |
|---|---|---|
| 1 | Busca e filtros | ✅ A 1440 px, a busca à esquerda com 396 px e os filtros à direita na mesma linha, também nas abas "Para chamar de volta" e "Aniversariantes"; a nota "Ajustar prazo" continua abaixo, na aba retorno. ❌ A 1024 px, "Aniversariantes" cai para a segunda linha, e com a ficha aberta o topo quebra: BUG-038. |
| 2 | Filtros e plano | ⏳ Não testado: precisa de uma conta de teste num plano sem o recurso. **Testado em 15/12/2026 no Free: ✅, ver a rodada "Bloqueios do plano Free" no fim do arquivo.** |
| 3 | Coluna Ações | ✅ Os 3 botões com dica (`title`). WhatsApp abre `wa.me/55…`; sem número, fica apagado (opacidade 0,3) e o clique não abre a ficha. Novo agendamento abre com a cliente já escolhida (`?clientId=`). Ver ficha abre o painel ao lado. Os cliques nos botões não abriram a ficha da linha. |
| 4 | Linhas e ordenação | ✅ A linha muda de cor ao passar o mouse (bem de leve: `rgba(250, 248, 246, 0.8)`). Ordenar por Atendimentos alterna a ordem. Com a ficha aberta, a tabela rola para o lado (a 1440 e a 1024 px). |

### D) Abaixo de 1024 px e celular
✅ A 900 px, o Financeiro fica sem gráfico e sem a busca da tabela, com o botão "+ Despesa". A 375 px, o Financeiro tem a linha Exportar/Vender pacote e os cartões 2×2 (com a dica das taxas), e Clientes tem a busca, os filtros embaixo dela e o botão flutuante, como antes.

Limpeza: apagados pelo REST os 3 atendimentos, os 6 lançamentos que restavam, a profissional temporária e as 2 clientes de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional e nenhum bloqueio.

## Reteste do BUG-036, BUG-037 e BUG-038 (commit 7b78d9e) e vitrine do login (commit 7fc70b2) · 14/12/2026
Web de produção (entry-8177ec19), conta "Teste 2". Dados de teste: a cliente "QA Larissa Sobrenometeste" com um atendimento concluído em 10/12 e a receita ligada a ele, mais 3 lançamentos em dezembro (04, 14 e 22/12).

### Retestes
| Bug | Resultado |
|---|---|
| BUG-036 | ✅ A 1440 px: o mouse mostra "Qui, 10/12"; o clique fixa, e a caixinha continua tirando o mouse e passando sobre o dia 22. Outro clique no dia 10 solta. Com o dia 10 fixo, clicar no dia 22 fixa "Ter, 22/12", que continua passando o mouse sobre o dia 4. Fechado. |
| BUG-037 | ✅ "Sobrenometeste" e "qa larissa sobrenometeste" acham a linha; a coluna continua com o nome curto ("QA S."); "zzz" mostra "Nada encontrado com essa busca". O texto de exemplo "Cliente ou descrição" cabe a 1024 px (116 px de texto em 147 px). Fechado. |
| BUG-038 | ✅ A 1024 px com a ficha: ela tem 380 px, "Clientes" numa linha só, a busca (328 px) em cima e os filtros embaixo ("Aniversariantes" passa para uma 2ª linha, inteiro), e a tabela rola para o lado (900 px em 370 px). A 1024 px sem a ficha: a busca em cima e os 3 filtros numa linha embaixo, sem cortar. A 1440 px sem a ficha: a busca (396 px) e os filtros na mesma linha. A 1440 px com a ficha: ela tem 460 px e a busca fica em cima dos filtros. Igual nas 3 abas. Fechado. |

### Vitrine do login (deslogado)
Para sair sem pedir senha, a sessão foi guardada no próprio navegador e devolvida no fim.

| # | Item | Resultado |
|---|---|---|
| 1 | Painel | ✅ A 1366×768, o painel rosé ocupa a metade direita, com o conteúdo de 94 px até cerca de 680 px. A 1440×900, 160 px acima e 156 px abaixo. A 1366×520, o painel rola (668 px de conteúdo em 520 px). |
| 2 | Cenas | ✅ Trocam a cada ~3,5 s (Agenda → Link online → Financeiro). Na Agenda aparece "Concluído • R$ 70" em verde. No Link online o cursor vai às 14:00 e aparece "Novo pedido pelo link!", inteiro, dentro do cartão. No Financeiro as barras crescem e o valor sobe de R$ 0,00 até R$ 345,00. No fim de cada cena o cursor vai até a próxima aba. |
| 3 | Abas e barrinhas | ✅ Clicar em "Link online" abre essa cena. Clicar na 1ª barrinha volta para a Agenda, e a troca seguinte vem ~3,4 s depois (a contagem recomeça). |
| 4 | Larguras | ✅ A 1024 px a vitrine aparece; a 1023 e a 768 px fica só o cartão de 440 px centralizado. A 375 px o login continua como antes. |
| 5 | Erros de temporizador | ✅ Sem erros nem avisos. Encolher a janela para 900 px no meio de uma cena desmonta a vitrine, e nada apareceu no console em 9 s. Depois de devolver a sessão, o app abriu sem erros novos. A limpeza do código cancela os temporizadores e para as animações. Não foi feito um login de verdade (sem senha em produção). |
| 6 | Reduzir movimento | ⏳ Não testado: o navegador embutido não simula essa opção. Pelo código, a vitrine fica sem cursor, mostra a cena pronta e troca a cada 7 s (`SCENE_MS * 2`). |

Observação (baixa): as barrinhas de baixo não têm nome para leitores de tela; como o painel todo é decorativo (`aria-hidden`), não afeta quem usa leitor de tela.

Limpeza: apagados pelo REST os 4 lançamentos, o atendimento e a cliente de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional e nenhum bloqueio.

## Ajustes do login: janela "Esqueci minha senha" e tela sem rolagem no notebook (commit 9416d27) · 14/12/2026
Web de produção (entry-6a9430f6), deslogado. A sessão da conta de teste foi guardada no próprio navegador e devolvida no fim. Nenhuma senha foi digitada; no campo de e-mail foi usado um endereço fictício. Nenhum dado criado.

### A) "Esqueci minha senha"
| # | Item | Resultado |
|---|---|---|
| 1 | Janela a partir de 768 px | ✅ A 1366×768 e a 768×900, a janela fica centralizada (desvio 0 nos dois eixos), sobre um fundo `rgba(0, 0, 0, 0.4)`. O cartão branco tem 420 px (`max-width: 420px`), cantos de 16 px, sombra `0 20px 48px` e 24 px de espaçamento interno. O X fica no canto superior direito. O X, o "Cancelar" e o clique fora fecham. O e-mail digitado no login vem preenchido. |
| 2 | Abaixo de 768 px | ✅ A 375 px continua a folha na base (encostada embaixo, largura toda), com o tracinho e sem X. |
| 3 | Enviar o link | ⏳ Não testado: não há e-mail de teste, e enviar dispararia um e-mail real. |

### B) Sem rolagem no notebook
| # | Item | Resultado |
|---|---|---|
| 1 | 1366×768 e 1366×650 | ✅ Nas abas Entrar e Criar conta, nenhuma coluna nem a página rola. A 1366×650 em Criar conta, os 4 campos e o botão aparecem inteiros (botão de 517 a 565 px, cartão de 60 a 590 px). Na vitrine, o logo (71–115 px) e as bolinhas (até 583 px) aparecem inteiros. |
| 2 | Campos e cartão | ✅ Campos com 44 px de altura; cartão do formulário com 24 px de espaçamento interno. |
| 3 | Título da vitrine | ✅ 24/30 px a 1366×768, 1366×650 e 1440×859; 30/38 px a 1440×900. |
| 4 | 1366×520 | ✅ As duas colunas rolam (formulário 594 px em 520 px; vitrine 564 px em 520 px), como reserva. |
| 5 | Abaixo de 768 px | ✅ A 767 e a 375 px, campos com a altura normal (46 px) e sem vitrine. |

## Link de agendamento, Agenda, Ajustes e Financeiro no computador (commits 8bb1574, 1242ccf, 5f2346d e 2c6c20d) · 14/12/2026
Web de produção (entry-1115f9c7), conta "Teste 2", a 1440×900 e a 1024×768; conferido também a 1023 px e no celular (375 px). Dados de teste: a cliente "QA Link Teste", um atendimento em 15/12, um concluído em 01/12 com a receita ligada, e um bloqueio de dia inteiro em 17/12. Para conferir o lucro em outro tema, o tema da conta foi trocado para Lavanda e voltou para Verde Sálvia.

### A) Link de agendamento (8bb1574)
| # | Item | Resultado |
|---|---|---|
| 1 | Barra de cima, com mouse | ✅ Não chama o compartilhar do sistema; copia `https://bellaflow.expo.app/agendar/<link do estúdio>` e mostra "Link copiado · Cole no WhatsApp ou na bio do Instagram." |
| 2 | Tela de toque | ✅ Com `pointer: coarse` simulado no computador, e no celular (375 px), abre o compartilhamento do aparelho (texto e link) e não copia. |
| 3 | Ajustes → Compartilhar link de agendamento | ✅ No computador, copia o mesmo link e mostra o aviso. |

### B) Agenda (1242ccf)
| # | Item | Resultado |
|---|---|---|
| 1 | Barra | ✅ Abaixo do título, com a largura toda (1176 px a 1440). ‹ Dezembro 2026 › à esquerda e Dia/Semana/Mês (260 px) à direita, nas mesmas posições e larguras nas três visões, a 1440 e a 1024. Fica parada; só a área de baixo rola. As setas andam uma semana no Dia e na Semana e um mês no Mês (Jan 2027 e Nov 2026). A semana de 29/11 a 05/12 mostra "Nov–Dez 2026". |
| 2 | Dia | ✅ Acima da grade, só a faixa da semana (e o cartão "Primeiros passos", das tarefas iniciais, enquanto não for dispensado). Sem título do dia, Bloquear, bloco vazio ou "Compartilhar meu link" (conferido num dia vazio, 16/12). Os avisos continuam: "QA dia bloqueado · Dia inteiro sem atendimentos" em 17/12 e "Estúdio fechado" no domingo. No resumo, "Compartilhar link" fica abaixo de "Copiar horários livres" e copia o link com o aviso. |
| 2b | Plano sem link e estúdio sem link | ⏳ Não testado: a conta é Empresarial e tem link. Pelo código, o botão passa por `requireFeature(hasPublicLink)` e só aparece quando há link. **Testado em 15/12/2026 no Free: ✅, ver a rodada "Bloqueios do plano Free" no fim do arquivo.** |
| 3 | Semana | ✅ A grade fica num cartão branco com cantos de 18 px e borda, e o contador "1 atendimento na semana · R$ 35,00 previsto" continua acima. |
| 4 | Mês | ✅ Só há um par de setas (o da barra); o calendário não repete a navegação. |

### C) Ajustes (5f2346d)
| # | Item | Resultado |
|---|---|---|
| 1 | Título | ✅ Rola junto com o conteúdo (sobe 188 px a 1440 e 152 px a 1024); não há faixa fixa. |
| 2 | Largura e espaço | ✅ Conteúdo centralizado: 1104 px de colunas (1152 menos o espaçamento) a 1440 e 729 px a 1024, com 24 px entre as colunas. |
| 3 | ESTÚDIO e NOTIFICAÇÕES | ✅ Na mesma altura (y 306 a 1440 e y 158 a 1024). |
| 4 | Versão | ✅ "Versão 1.0.0" centralizada abaixo das duas colunas. |

### D) Financeiro (2c6c20d)
| # | Item | Resultado |
|---|---|---|
| 1 | Troca de mês no cabeçalho | ✅ ‹ Dezembro de 2026 › acima do título. Vai até Dezembro de 2027 (12 meses à frente; a seta fica apagada) e volta até Dezembro de 2025 (o limite do histórico desta conta; a seta fica apagada). "Hoje" aparece fora do mês atual e volta para Dezembro de 2026. A linha de mês dentro da página não aparece no computador. |
| 2 | Lucro líquido real | ✅ Borda na cor do tema a 40% e fundo a 5%, sem sombra: Verde Sálvia `rgba(92, 122, 103, 0.4 / 0.05)` e Lavanda `rgba(125, 110, 152, 0.4 / 0.05)`. |
| 3 | Mês sem lançamentos | ✅ Em janeiro de 2026, o gráfico vira uma área de 140 px com ícone e "Nenhuma movimentação registrada neste período", sem eixo. As Transações mostram "Nenhuma movimentação neste mês" e "+ Lançar primeira movimentação", que abre "Nova despesa". A página não rola a 1440×900. |
| 4 | Mês com dados | ✅ Gráfico, tabela e busca como antes (a 1440 e a 1024, sem rolagem para o lado). |

Observação (baixa): como o fundo do lucro é transparente a 5%, o cartão fica com a cor do fundo da página, um pouco mais escuro que os cartões brancos ao lado, e não mais claro.

### Abaixo de 1024 px e no celular
✅ A 1023 px, a Agenda volta ao cabeçalho antigo ("Dez 2026" com as setas, título do dia, Bloquear, bloco vazio e "Compartilhar meu link"). O Financeiro volta à linha de mês dentro da página, sem ir para meses futuros. Ajustes fica numa coluna só. No celular, a Agenda está igual a antes, e "Compartilhar meu link" abre o compartilhamento do aparelho.

Limpeza: apagados pelo REST a receita, os 2 atendimentos, o bloqueio e a cliente de teste; o tema voltou para Verde Sálvia. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional e nenhum bloqueio.

## Clientes e Hoje no computador (commit d8c08e4) · 14/12/2026
Web de produção (entry-dfeeec24), conta "Teste 2", a 1440×900 e a 1024×768; conferido também a 1023 px e no celular (375 px). Dados de teste: a cliente "QA Carla Selo" e de 1 a 8 atendimentos para hoje.

### A) Clientes
| # | Item | Resultado |
|---|---|---|
| 1 | Busca e filtros | ✅ Só existe o campo da barra de cima. Os filtros ficam à esquerda, no topo da lista (Todas em x 267). |
| 2 | Busca com Enter e selo | ❌ Buscar "carla" e apertar Enter filtra a lista e mostra o selo "carla" ✕ antes dos filtros. Clicar no selo limpa a busca e a lista volta inteira; sem busca, não há selo. `?filtro=retorno` abre "Para chamar de volta" marcado. Mas, depois de limpar pelo selo, buscar o mesmo termo de novo não faz nada: **BUG-039**. |
| 3 | Atalho C | ✅ O botão mostra o selo C ("Nova cliente (atalho C)"). Com Clientes aberta e fora de um campo, C abre Nova cliente. Digitar "c" na busca de cima ou no campo Nome não abre nada (o campo recebe "cccC"). Na Agenda e em Hoje, C não faz nada. N abre Novo agendamento e / leva à busca. |
| 4 | Tabela e ficha | ⚠️ A tabela fica no cartão branco (cantos de 18 px). A ficha tem 460 px a 1440 e 380 px a 1024. As ações aparecem e a ordenação por nome inverte. Com a ficha, a tabela rola para o lado (900 em 706 px a 1440 e 900 em 370 px a 1024). Mas, a 1024 com a ficha, os filtros não quebram linha e "Aniversariantes" fica cortado: **BUG-040**. |

### B) Hoje
| # | Item | Resultado |
|---|---|---|
| 1 | Mesma altura | ✅ Com 1 atendimento, "Atendimentos de hoje" estica até o fim do último cartão da direita (os dois em y 650 a 1440 e em y 698 a 1024). Com 8 atendimentos, a esquerda vai até y 827 e a direita fica mais curta, como esperado. |
| 2 | Dia vazio | ✅ O cartão estica até y 650, e o ícone, "Nenhum atendimento hoje" e "+ Novo agendamento" ficam centralizados (o texto fica 11 px abaixo do centro por causa do ícone acima). |
| 3 | Espaços na direita | ✅ A coluna usa `gap: 16px`. Do fim de "Abrir a agenda do dia" ao título dos aniversariantes, e do cartão dos aniversariantes ao título seguinte, a distância é igual (20 px: os 16 px mais 4 px de margem do título; 44 px a 1024). |

### Abaixo de 1024 px e no celular
✅ A 1023 e a 375 px, Clientes volta ao campo de busca próprio, aos filtros quebrando linha e ao botão redondo de "Nova cliente"; C não abre nada.

Observação (baixa, já existia antes deste commit): no celular, a tela /hoje (escondida da barra de abas, só abre pelo endereço) mostra as duas colunas espremidas lado a lado, com textos quebrando letra por letra.

Limpeza: apagados pelo REST os 8 atendimentos e a cliente de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional, nenhum bloqueio e o tema Verde Sálvia.

## Reteste do BUG-039 e do BUG-040 (commit 9540efc) · 14/12/2026
Web de produção (entry-c2acd71f), conta "Teste 2". Dado de teste: a cliente "QA Carla Selo".

| Item | Resultado |
|---|---|
| BUG-039 | ✅ Buscar "carla" e apertar Enter leva a `/clientes?q=carla` com o selo. Clicar no selo deixa o endereço `/clientes`, e a lista volta inteira. Buscar "carla" de novo filtra e o selo volta (testado duas vezes). Recarregar depois de limpar abre a lista inteira, sem selo e com a busca vazia. Fechado. |
| BUG-040 | ✅ A 1024 com a ficha (lista até x 624, ficha a partir de x 644): sem busca, "Aniversariantes de dezembro" desce para a 2ª linha (x 267 a 438). Com o selo "carla", o selo, Todas e "Para chamar de volta" ficam na 1ª linha (até x 575) e "Aniversariantes" na 2ª (até x 551). Nada fica embaixo da ficha. A 1440 e a 1024 sem a ficha, os 3 filtros ficam numa linha. Fechado. |
| Regressão | ✅ `?filtro=retorno` abre "Para chamar de volta" marcado. C abre Nova cliente. A 1023 e a 375 px, Clientes tem o campo de busca próprio, os filtros quebrando linha e o botão redondo; C não abre nada. |

Limpeza: apagada a cliente de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional e nenhum bloqueio.

## /hoje no celular e abaixo de 1024 px (commit 6cb22a1) · 14/12/2026
Web de produção (entry-4541896d), conta "Teste 2". Nenhum dado criado. Para o item 4, a sessão foi guardada no próprio navegador e devolvida no fim (sem senha).

| # | Item | Resultado |
|---|---|---|
| 1 | 375 e 1023 px | ✅ Abrir /hoje pelo endereço leva direto para a Agenda (/). No primeiro instante aparece só a barra de abas, sem as colunas de Hoje. A 1023, com navegação interna para /hoje e um observador ligado na página, o texto "Atendimentos de hoje" não apareceu em nenhum momento. "Voltar" depois do redirecionamento leva à tela anterior (Clientes), sem vaivém entre /hoje e /. Isso resolve a observação da rodada de d8c08e4. |
| 2 | 1024 e 1440 px | ✅ Hoje abre pelo endereço e pelo menu lateral, com as duas colunas ("Atendimentos de hoje" em x 256 e "Agora" em x 760, a 1024). |
| 3 | Estreitar em Hoje | ✅ De 1440 para 900 px com Hoje aberta, a página vai para a Agenda. O console mostrou só "ResizeObserver loop completed with undelivered notifications", que aparece igual ao estreitar Clientes (é do redimensionamento, não do redirecionamento). |
| 4 | Deslogado | ✅ /hoje leva ao login, a 1440 e a 375 px. |

## Busca da barra de cima no computador (commit f08d2c2) · 14/12/2026
Web de produção (entry-9b76afbe), conta "Teste 2". Dados de teste: a cliente "QA Pedido Link" com 2 pedidos pelo link (16 e 17/12, `pendente`, `source = online`).

### Sem pedidos pelo link
✅ Medido em Hoje, Agenda, Clientes e Financeiro (iguais nas 4 telas). O texto de exemplo nunca corta. Os botões ficam encostados à direita, numa linha só, sem sair da barra (62 px de altura).

| Largura | Texto de exemplo | Texto / espaço | Campo |
|---|---|---|---|
| 1024 | "Buscar cliente" | 85 / 258 px | 335 px |
| 1100 | "Buscar cliente" | 85 / 334 px | 411 px |
| 1199 | "Buscar cliente" | 85 / 343 px | 420 px |
| 1200 | "Buscar cliente por nome ou telefone" | 224 / 343 px | 420 px |
| 1280 | "Buscar cliente por nome ou telefone" | 224 / 343 px | 420 px |
| 1440 | "Buscar cliente por nome ou telefone" | 224 / 343 px | 420 px |

### Com "2 pedidos pelo link"
| Largura | Resultado |
|---|---|
| 1024 | ❌ Busca de 200 px ("Buscar cliente" inteiro), mas "Novo agendamento" vai até x 1036 e fica cortado na borda: **BUG-041**. |
| 1100 | ✅ Busca de 240 px; tudo cabe e fica encostado à direita. |
| 1199 | ✅ Busca de 339 px. |
| 1200 | ✅ Busca de 340 px; "Buscar cliente por nome ou telefone" cabe (224 / 264 px). |
| 1280 e 1440 | ✅ Busca de 420 px. Na 1440, conferido nas 4 telas. |

### Atalhos e selo
✅ O selo "/" aparece à direita do campo vazio e some ao digitar. A tecla / foca o campo. Enter com "pedido" leva a `/clientes?q=pedido`, filtrado, e o campo de cima volta vazio, com o selo. N abre Novo agendamento.

### Abaixo de 1024 px e no celular
✅ A 1023 e a 375 px a barra não aparece; os pedidos ficam na faixa "2 pedidos pelo link aguardando você" da Agenda, como antes. Nada rola para o lado.

Limpeza: apagados pelo REST os 2 pedidos e a cliente de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional e nenhum bloqueio.

## Reteste do BUG-041: barra de cima a 1024 px com pedidos pelo link (commit 81946af) · 14/12/2026
Web de produção (entry-f48cb7ff), conta "Teste 2". Dados de teste: a cliente "QA Pedido Link" com 2 pedidos pelo link (16 e 17/12, `pendente`, `source = online`).

### Com 2 pedidos, abaixo de 1200 px
✅ Medido em Hoje, Agenda, Clientes e Financeiro (iguais nas 4 telas). O texto de exemplo é "Buscar cliente", que cabe inteiro em todas as larguras. A barra aparece como "2 pedidos", o ícone do link e "Novo agendamento N". O último botão fica a 24 px da borda (o padding), nada quebra de linha e nada rola para o lado. **BUG-041 fechado.**

| Largura | Busca | "Novo agendamento" | Selo N |
|---|---|---|---|
| 1024 | 353 px | x 791–1000 | x 964–984 |
| 1060 | 389 px | x 827–1036 | x 1000–1020 |
| 1100 | 420 px | x 867–1076 | x 1040–1060 |
| 1199 | 420 px | x 966–1175 | x 1139–1159 |

### A partir de 1200 px
✅ Com 2 pedidos, nas 4 telas, voltam os textos completos: "Buscar cliente por nome ou telefone", "2 pedidos pelo link" e "Link de agendamento". O botão do link fica sem `title`.

| Largura | Busca | Texto / espaço |
|---|---|---|
| 1200 | 340 px | 224 / 264 px |
| 1280 | 420 px | 224 / 343 px |
| 1440 | 420 px | 224 / 343 px |

Sem pedidos (depois da limpeza), a 1024 px a busca fica com 420 px, o link só com o ícone e "Novo agendamento" em x 791–1000.

### Botão só com o ícone (1100 px)
✅ Ao passar o mouse, o botão (`<button>`, focável) tem `title="Copiar link de agendamento"`. A dica do navegador em si não aparece em captura de tela. O leitor de tela lê "Copiar link de agendamento" (árvore de acessibilidade). O clique mostra "Link copiado · Cole no WhatsApp ou na bio do Instagram." e escreve na área de transferência.

### Estreitar e alargar em volta de 1200 px
✅ Ciclo 1199 → 1200 → 1150 → 1440, sem trocar de tela. Os rótulos, o texto de exemplo e o `title` trocam nos dois sentidos, e a 1440 o `title` sai do botão. Nenhum erro novo no console; os 401 que aparecem são de um carregamento antigo, da rodada deslogada.
- Observação: ao estreitar, a troca aparece em ~0,1 s. Ao alargar, leva 0,7–0,9 s, e uma leitura feita 600 ms depois ainda pegou o modo estreito. Pode ser a emulação de tamanho do navegador de teste; sem efeito visível para quem usa.

### Não testado
- Plano sem link (o botão não deve aparecer): precisa de uma conta de teste Free/Básico, que ainda não existe. Pelo código, o botão só é desenhado quando há link (`link ? … : null`), como antes. **Testado em 15/12/2026 no Free: ✅, ver a rodada "Bloqueios do plano Free" no fim do arquivo.**

Limpeza: apagados pelo REST os 2 pedidos e a cliente de teste. Conferido no banco: sobraram só os 2 agendamentos de novembro, a cliente "Bruno", a despesa de R$ 10 em Materiais, nenhuma profissional e nenhum bloqueio.

## Filtros do Financeiro por forma de pagamento e serviço (commit e2f9274) · 14/12/2026
Web de produção (entry-7210d732), conta "Teste 2". A conta já tinha os dados de exemplo do app (carregados hoje às 18:08, `is_example`, não criados pelo QA): 10 receitas de dezembro com Pix, Crédito, Débito e Dinheiro, duas com 2 serviços ("Manicure + Pedicure" e "Esmaltação em gel + Nail art (por unha)"). Foram mantidas. Dados criados pelo QA: a cliente "QA Financeiro", a venda de pacote "QA Pacote Manicure" (R$ 120, Crédito) e 2 despesas (R$ 50 Aluguel no Pix; R$ 20 Materiais sem forma). Dezembro ficou com 13 transações e saldo +R$ 963,00.

### A. Computador (1440 e 1024 px)
| # | Item | Resultado |
|---|---|---|
| 1 | Botões e listas | ✅ "Pagamento ▾" e "Serviço ▾" ficam depois da busca. Cada lista abre logo abaixo do botão, com as contagens certas: Pix (7), Crédito (3), Débito (1), Dinheiro (1); 9 serviços, com Esmaltação em gel (3) e Design com henna (2) primeiro. Só aparece o que existe no período; o pacote de Manicure não conta como serviço. Fecham com clique fora, com o X e com Esc. Observação: o clique fora também chega ao que está embaixo (abriu a dica do gráfico). |
| 2 | Combinações | ✅ Crédito + Débito: 4 transações, +R$ 400,00 (inclui o pacote). "Esmaltação em gel": 3 transações, +R$ 218,00, inclusive "Esmaltação em gel + Nail art"; o pacote e as despesas somem. Esmaltação + Pix: 2 transações, +R$ 148,00. |
| 3 | Botão ativo e selos | ✅ "Pagamento · 2" e "Serviço · 1", coloridos. Os selos ficam numa linha embaixo, e o ✕ tira só aquele filtro (tirar Esmaltação deixou só Pix). "Limpar filtros" tira todos e volta para 13 transações. |
| 4 | Resumo à direita | ✅ Pix: 7, +R$ 508,00. Pix + Saídas: 1, −R$ 50,00. Pix + Entradas: 6, +R$ 558,00. Pix + busca "Fernanda": 2, +R$ 148,00. Todas as contas conferem. |
| 5 | Cartões, período e vazio | ✅ Os cartões (R$ 1.033,00 / R$ 70,00 / R$ 945,14 / 10) e o gráfico não mudam com nenhum filtro. Pix + busca "Juliana", que pagou em dinheiro: "0 transações · R$ 0,00" e "Nada encontrado com esses filtros". ❌ Trocar de período esconde o filtro, mas ao voltar ele reaparece: **BUG-042**. |
| 6 | 1024 px | ✅ A linha de cima quebra em duas: "Transações · Todas/Entradas/Saídas · busca · Pagamento" e, embaixo, "Serviço" e o resumo. Nada é cortado e nada rola para o lado. A lista de 9 serviços rola dentro dela (305 de 414 px). ❌ Com o botão na metade de baixo da tela, a lista sai pela borda de baixo e o último serviço fica inalcançável: **BUG-043**. |

### B. Celular (375 px, web)
| # | Item | Resultado |
|---|---|---|
| 1 | Folha "Filtrar" | ✅ O botão fica abaixo de "Transações". A folha "Filtrar transações" mostra "Forma de pagamento" e "Serviço", com as mesmas contagens. "Ver N transações" acompanha a seleção (13 → 3 → 4 → 0) e fecha a folha. "Limpar" só aparece com filtro ligado, tira tudo e some. |
| 2 | Com filtro | ✅ "Filtrar · 2" colorido, selos Crédito ✕ e Débito ✕, "Limpar filtros" e "4 transações · +R$ 400,00" acima da lista. O ✕ de Crédito deixa "1 transação · +R$ 70,00". Dinheiro + Esmaltação: "0 transações · R$ 0,00" e "Nada encontrado com esses filtros". |
| 3 | Cartões e período | ✅ Os cartões ficam com o mês inteiro. ❌ Mesmo BUG-042: ao voltar de "Esta semana" ou de novembro, o filtro Débito reaparece. |
| 4 | Mês sem movimentação | ⚠️ Não deu para abrir um mês vazio: não há como avançar além do mês atual, e novembro tem a despesa da base. Pelo código, o botão só é desenhado quando o período tem transações (`filtered.length ? <MobileFinanceFilters …> : null`), e o vazio de antes continua. Em novembro (só uma despesa sem forma), a folha mostra "Nenhuma forma de pagamento no período." e "Nenhum atendimento no período.", sem botões soltos. |

Não testado: o app no celular (só a web a 375 px).

Limpeza: o pacote foi apagado pelo `delete_package`, que também apagou a receita dele. As 2 despesas e a cliente de teste foram apagadas pelo REST. Conferido no banco: 11 transações (as 10 de exemplo e a despesa de R$ 10 da base), nenhuma com "QA", nenhum pacote. A cliente "Bruno" e os seus 2 agendamentos de novembro estão iguais; tema #6B8E78; nenhuma profissional e nenhum bloqueio. Os dados de exemplo ficaram como estavam.

## Reteste dos BUG-042 e BUG-043 e do clique fora das listas do Financeiro (commit c052b3c) · 14/12/2026
Web de produção (entry-c7f18042), conta "Teste 2", com os dados de exemplo mantidos. Dados criados pelo QA: 2 despesas em 13/12 (R$ 50 Aluguel no Pix; R$ 20 Materiais sem forma). Dezembro ficou com 12 transações e saldo +R$ 843,00.

| # | Item | Resultado |
|---|---|---|
| 1 | BUG-042 no computador (1024×768) | ✅ Pix ligado ("7 transações · +R$ 508,00"), "Esta semana" e de volta a "Este mês": "Pagamento" sem número, sem selos, sem "Limpar filtros" e com a lista inteira ("12 transações · +R$ 843,00"). Com Pix + Esmaltação em gel ("2 transações · +R$ 148,00"), novembro e de volta a dezembro: o mesmo, filtro apagado. **BUG-042 fechado.** |
| 2 | BUG-042 no celular (375 px, web) | ✅ Com Pix ("Filtrar · 1"), "Esta semana" e de volta: botão "Filtrar", sem selos e sem linha de resumo. Com Pix + Esmaltação ("Filtrar · 2"), novembro e de volta: o mesmo. |
| 3 | BUG-043, Serviço a 1024×768 | ✅ Com o botão em y 440–467, a lista abre embaixo (y 473–756, altura máxima de 283 px) e rola por dentro; "Pedicure (1)" é alcançada e marcada ("1 transação · +R$ 75,00"). Com o botão em y 693–720, perto do fim da janela, a lista abre para cima (y 327–687). **BUG-043 fechado.** |
| 4 | BUG-043, Pagamento a 1024×768 | ✅ O botão fica em x 860–968, e a lista é puxada para dentro (x 716–1016, 8 px da borda direita). Ela abre para cima (y 503–650) e não passa da borda. |
| 5 | Clique fora | ✅ Lista aberta e clique numa barra do gráfico (dias 11 e 14): a lista só fecha. A dica aparece enquanto o mouse está na barra, mas some ao tirar o mouse, ou seja, não ficou presa. Para comparar, um clique direto na barra deixa a dica presa. Clique fora em cima de "Entradas": a lista fecha e o filtro Entradas não liga (continuam 12 transações). O X e o Esc também fecham. |
| 6 | Regressão no computador | ✅ Contagens Pix (7), Crédito (2), Débito (1), Dinheiro (1); 9 serviços. O ✕ do selo Pedicure tira só esse filtro. Débito + Saídas: "0 transações · R$ 0,00" e "Nada encontrado com esses filtros". "Limpar filtros" tira o Débito e mantém "Saídas", que não é filtro da lista ("2 transações · −R$ 70,00"). Cartões e gráfico iguais com qualquer filtro. |
| 7 | Regressão no celular | ✅ "Filtrar transações" com as mesmas contagens. "Ver N transações" acompanha a seleção (12 → 7 → 2 → 1 → 0) e fecha a folha. Débito + Pedicure: "Nada encontrado com esses filtros". "Limpar" tira tudo (volta a "Ver 12"). Crédito: "Filtrar · 1", selo e "2 transações · +R$ 210,00"; o ✕ do selo volta à lista inteira. |

Observação: depois de marcar um item, a lista de baixo encolhe e a página sobe, mas a janela da lista fica onde abriu (fica solta sobre a tabela até ser fechada). Não atrapalha o uso.

Não testado: o app no celular (só a web a 375 px).

Limpeza: as 2 despesas foram apagadas pelo REST. Conferido no banco: 11 transações (as 10 de exemplo e a despesa de R$ 10 da base), nenhuma com "QA"; 17 agendamentos (os 2 da cliente "Bruno" e os 15 de exemplo); nenhum pacote e nenhuma profissional. Os dados de exemplo ficaram como estavam.

## Bloqueios do plano Free (web, commit c052b3c) · 15/12/2026
Web de produção, conta de teste "QA Estúdio", posta no Free pelo usuário por SQL e conferida no banco (`free`, assinatura ativa). Base: 19 clientes no banco (17 na lista, 2 removidas), 5 serviços ativos de 15, 200 agendamentos (10 não cancelados em dezembro), 28 transações e 2 pacotes. A conta tem link cadastrado.

### Computador (1440 e 1024 px)
| # | Item | Resultado |
|---|---|---|
| 1 | Hoje | ✅ A 1440 e 1024 px, "Aniversariantes da semana" e "Clientes para chamar de volta" mostram cadeado, texto e "Ver planos", sem nome de cliente. Tocar abre "Retorno de clientes · Disponível no plano Intermediário". |
| 2 | Clientes | ✅ "Para chamar de volta", "Aniversariantes" e Exportar abrem o aviso; "Todas" continua marcada, com as 17. `/clientes?filtro=retorno` e `?filtro=aniversario` caem em "Todas". Os números (9 e 1) aparecem nos botões. |
| 3 | Botão do link | ✅ **Com link cadastrado, o botão aparece no Free**, na barra de cima (1440 e 1024) e em "Compartilhar link" na Agenda (Dia), e abre o aviso do Intermediário. Nunca copiou nem compartilhou o link. A anotação antiga "o botão não deve aparecer" só vale para estúdio sem link, o que não foi testado. |
| 4 | Link público, sem login | ✅ A cliente vê o nome do estúdio e "O agendamento online está indisponível no momento.", sem horários. Esta conta não tem telefone, então não há botão de WhatsApp. Reserva feita direto no banco, sem login: recusada com cliente nova (`PLAN_LIMIT:clients`) e com cliente já cadastrada ("O estúdio não está recebendo agendamentos pelo link agora"). |
| 5 | Financeiro | ✅ Exportar e Vender pacote abrem o aviso. Filtros em novembro: Pix 13 transações, +R$ 1.155,00; Manicure 10, +R$ 390,00; "Limpar filtros" volta às 28, +R$ 515,60. O lucro ainda desconta as taxas das vendas antigas, gravadas antes do Free. |
| 6 | Ajustes | ✅ Link, retorno e push pedem o Intermediário; taxas, o Básico; equipe, "Em breve no plano Empresarial". "Avisar agendamentos online" fica desligado, com "Disponível a partir do plano Intermediário". Aparência: 5 paletas com cadeado (Básico) e cor personalizada (Intermediário); só Rosé Antigo fica livre. Em Dados do estúdio, o link e o atendimento a domicílio têm cadeado. ❌ Pelo endereço direto, três telas abrem: **BUG-044**. |
| 7 | Repetição | ✅ "Não se repete" tem cadeado e abre "Agenda recorrente · Básico". O banco também recusa (`PLAN_LIMIT:recurrence`). |
| 8 | Limite de clientes | ✅ "Nova cliente" abre o formulário; ao cadastrar, "Mais de 10 clientes", e o que foi digitado fica. O mesmo em "Nova cliente" dentro do agendamento. Nada é gravado. |
| 8 | Limite de serviços | ✅ Adicionar e reativar abrem "Mais de 3 serviços ativos". Com 5 ativos, a tela mostra "Acima do limite do plano Free… Desative 2 serviços", e agendar avisa o mesmo com o caminho "Ver serviços". Quando o banco é quem recusa, o app mostra o aviso de upgrade, sem erro técnico. |
| 8 | Limite de 20 agendamentos | ✅ Com 20 em dezembro, o banco recusa o 21º e o app mostra "Mais de 20 agendamentos no mês · Básico". Para chegar a esse aviso na tela, os 3 serviços ativos foram simulados só no navegador. |
| 8 | Dados acima do limite | ✅ As 17 clientes, os 5 serviços, os agendamentos e as transações continuam visíveis. |

### Celular (375 px, web)
✅ `/hoje` leva à Agenda; "Compartilhar meu link" abre o aviso. Clientes (filtros, Exportar e `?filtro=retorno`), Financeiro (Exportar, Vender pacote, filtro Pix com "Ver 13 transações") e Ajustes (link, equipe, taxas, retorno, push, paletas e cor) iguais ao computador.
✅ Mês sem movimentação (pendente da rodada e2f9274): em dezembro, vazio nesta conta, o botão "Filtrar" não aparece, só "Nenhuma movimentação registrada neste período".

Observações, sem bug aberto:
- Com o mês vazio a 375×812, o botão flutuante "+ Despesa" cobre a ponta do "+ Lançar despesa" do meio da tela. A página rola.
- Em Ajustes, link e equipe mostram o plano necessário ("Intermediário", "Empresarial"); taxas não mostra nada e retorno mostra "20 dias".
- "Dá para reativar quando quiser" não vale enquanto a conta estiver no Free com 3 serviços ativos.

Não testado: plano Básico; estúdio sem link; um agendamento aceito no Free com até 3 serviços (exigiria desativar 2 serviços que o Free não deixa reativar); o botão "Ver serviços" (o navegador de teste não mostra a confirmação); "Carregar dados de exemplo" no Free; o app no celular.

Limpeza: os 10 agendamentos de teste foram apagados pelo REST. Clientes, agendamentos, serviços, transações, pacotes e perfil ficaram idênticos, registro por registro, ao que eram no começo. O plano segue no Free: quem volta ao anterior é o usuário.

## Plano Básico: o que libera e o que continua bloqueado (web, commit c052b3c) · 15/12/2026
Web de produção (entry-c7f18042), conta de teste "QA Estúdio", posta no Básico pelo usuário e conferida no banco (`basic`, assinatura ativa). Mesma base da rodada do Free. Nenhum bug novo; o BUG-044 também vale no Básico.

### Liberado (1440 px)
| Item | Resultado |
|---|---|
| Taxas de pagamento | ✅ Débito salvo em 3,49% e devolvido a 1,99%, conferido no banco. Atendimento de R$ 100,00 concluído no crédito (pelo banco): taxa de R$ 4,99 e líquido de R$ 95,01. |
| Aparência | ✅ As 6 paletas sem cadeado. Verde Sálvia aplicado (gravado, e os botões mudam de cor) e devolvido a Rosé Antigo. |
| Serviços | ✅ O 6º serviço ativo é gravado, sem aviso de limite. |
| Clientes | ✅ Cliente nova cadastrada com 17 na lista, sem aviso. |
| Repetição e limite de 20 por mês | ✅ "Semanal", 6 sessões: avisa que 29/12 cai nas férias e "Pular datas com conflito" cria as outras 5. Uma delas foi o 21º agendamento de dezembro, aceito. |
| Comprovante em imagem | ✅ "Baixar imagem" gera o PNG, sem aviso de upgrade (o arquivo não foi salvo no computador). |
| Regiões e deslocamento | ✅ Sem o aviso de plano; bairro cadastrado. |

### Continua bloqueado (1440 e 375 px)
| Item | Resultado |
|---|---|
| Hoje (só 1440 px) | ✅ "Aniversariantes da semana" e "Clientes para chamar de volta" com "Ver planos", sem nomes; abrem o aviso do Intermediário. |
| Link de agendamento | ✅ Barra de cima, Agenda e Ajustes abrem o aviso do Intermediário; nada foi copiado. O link público mostra "O agendamento online está indisponível no momento." |
| Clientes e Financeiro | ✅ "Para chamar de volta", "Aniversariantes", Exportar (nas duas telas) e Vender pacote: Intermediário. O banco recusa a venda do pacote. |
| Ajustes | ✅ Retorno e cor personalizada: Intermediário. Equipe: "Em breve no plano Empresarial". "Avisar agendamentos online" não liga e pede o Intermediário (só 1440 px). |
| Endereço direto | ❌ `/ajustes/retorno` e `/pacote/novo` abrem inteiros: **BUG-044**. |

Observação, sem bug aberto: a 375 px, em Taxas de pagamento, a dica "Geralmente 0" de Pix e Dinheiro aparece cortada ("Geralment").

Não testado: agendamento a domicílio com a taxa do bairro; link público aberto sem login neste plano (foi aberto com a conta conectada); troca de paleta e cadastros a 375 px; o app no celular; estúdio sem link.

Limpeza: apagados 1 cliente, 1 serviço, 15 agendamentos, 1 transação e 1 bairro de teste. Clientes, agendamentos, serviços, transações e pacotes ficaram idênticos à base, registro por registro; no perfil só mudou a data de atualização. A conta segue no Básico.

## Reteste do BUG-044 e ajustes do commit deb0270 · 15/12/2026
Web de produção (entry-9f60ea26), conta "QA Estúdio" no Free, conferida no banco.

| # | Item | Resultado |
|---|---|---|
| 1 | Endereço direto, a 1440 e 375 px | ✅ `/ajustes/taxas` (Básico), `/ajustes/retorno` e `/pacote/novo` (Intermediário) e `/ajustes/profissional` ("Em breve no plano Empresarial") mostram cadeado, nome do recurso, plano, "Ver planos" e "Voltar", sem o formulário. **BUG-044 fechado.** |
| 1 | Botões | ✅ "Ver planos" abre a tela de planos (conferido em Profissional a 1440 e em Taxas a 375). "Voltar" leva à Agenda (Profissional a 1440, Retorno a 375). |
| 2 | Ajustes, a 1440 e 375 px | ✅ Taxas mostra "Básico" e Retorno, "Intermediário"; tocar abre o aviso de upgrade, sem sair da tela. |
| 3 | Financeiro a 375 px | ✅ Em dezembro e em "Esta semana", sem movimentação, só aparece "+ Lançar despesa", que abre "Nova despesa". Em novembro, com movimentação, o "+ Despesa" flutuante aparece. |

Não testado: telas abertas num plano que tenha os recursos (valores salvos e F5 sem piscar o cadeado) e a dica "Ex: 0" em Taxas a 375 px, porque a conta conectada está no Free; editar uma profissional já cadastrada; o app no celular.

Nenhum dado foi criado.

## Plano Intermediário: telas abertas pelo endereço direto e recursos liberados (commit deb0270) · 15/12/2026
Web de produção (entry-9f60ea26), conta "QA Estúdio" posta no Intermediário pelo usuário e conferida no banco (`pro`, assinatura ativa). Completa o reteste do BUG-044. Nenhum bug novo.

### Recarregar a tela (o cadeado pisca?)
Cada tela foi carregada do zero dentro de uma moldura na página e observada em intervalos de cerca de 8 ms.
| Caso | Resultado |
|---|---|
| Taxas, Retorno e Novo pacote (1440 e 375 px) | ✅ Do carregamento direto para o formulário, sem cadeado. Taxas com 1,99% e 4,99%; retorno com 20 dias marcado. |
| Sem dados guardados no navegador (aparelho novo) | ✅ Taxas mostra só o carregamento até os dados chegarem, e depois o formulário. |
| Dados guardados ainda no Free (logo depois de assinar; simulado só no navegador) | ⚠️ O cadeado aparece por cerca de 0,85 s e dá lugar ao formulário sozinho. Só no primeiro carregamento depois da troca de plano. Sem bug aberto. |
| Nova profissional (1440 e 375 px) | ✅ Continua com o cadeado, "Em breve no plano Empresarial". |

### Recursos
| Item | Resultado |
|---|---|
| Taxas a 375 px | ✅ A dica "Ex: 0" aparece inteira. |
| Hoje (1440 px) | ✅ Aniversariantes e "Clientes para chamar de volta" abertos, com "Ver todas (9)". |
| Link de agendamento | ✅ Barra de cima copia o link; "Compartilhar meu link" a 375 px abre o compartilhamento. O link público mostra os 5 serviços. |
| Clientes | ✅ "Para chamar de volta" (9), aniversariantes (1) e `?filtro=retorno` a 375 px. Exportar abre com Excel e CSV. |
| Financeiro | ✅ Exportar abre com PDF, Excel e CSV. Pacote de 4x Pedicure vendido no crédito: R$ 160,00, taxa de R$ 7,98, receita lançada. |
| Ajustes | ✅ A 1440 e 375 px, Taxas volta a mostrar "Créd. 4,99%" e Retorno, "20 dias". Prazo de retorno salvo em 30 e devolvido a 20 dias. Cor #336699 aplicada e devolvida a Rosé Antigo. Equipe segue "Em breve no plano Empresarial". |

Não testado: o texto "Não definidas" em Taxas (a conta tem taxa cadastrada); reserva feita até o fim pelo link público; link público sem login neste plano; os arquivos exportados (nada foi baixado); envio de notificação; editar uma profissional já cadastrada; o app no celular.

Limpeza: o pacote foi apagado pelo `delete_package`, junto com a receita. Clientes, agendamentos, serviços, transações e pacotes idênticos à base, registro por registro; no perfil só mudou a data de atualização. A conta segue no Intermediário.
