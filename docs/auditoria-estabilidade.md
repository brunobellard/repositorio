# Auditoria de estabilidade e travamentos — Bellaflow

Data: 12/12/2026. Escopo: código em `src/` (commit `426cb1c`). Nada foi alterado ainda.
Documentação conferida no Context7: Expo Router (ErrorBoundary), Sentry React Native 8.x (App Hang/ANR,
`wrapExpoRouterErrorBoundary`), PostHog React Native, supabase-js 2.119 (opção `db.timeout`, `global.fetch`),
RevenueCat `react-native-purchases` (códigos de erro de rede) e NativeWind 4 (custo do `cssInterop`).

Legenda de gravidade: 🔴 alta (pode deixar o app parado numa tela) · 🟠 média (lentidão ou aviso errado) · 🟢 baixa.

---

## 1. Arquivos críticos em `src/app` (os `_layout.tsx`)

**Arquivos:** `src/app/_layout.tsx` (porta de entrada: login, primeiro acesso, telas protegidas),
`src/app/(tabs)/_layout.tsx` (as 4 abas), e os "porteiros" que ele usa: `src/data/auth.tsx`,
`src/data/biometric-lock.tsx`, `src/data/store.tsx`.

### 1a. Risco de "login em loop" (app pulando entre login e agenda)

**Resultado: risco baixo.** As três regras de acesso (login / primeiro acesso / agenda) nunca valem ao
mesmo tempo, e cada uma manda para uma tela que a outra libera. Também já existe proteção para abrir o
app sem internet com a sessão vencida (usa a sessão salva no aparelho). Não encontrei caminho de loop.

O risco real é outro: **ficar parado na tela de abertura ou num carregando sem fim**:

| # | Onde | O que acontece | Gravidade |
|---|------|----------------|-----------|
| L1 | `auth.tsx` linha 50 | A leitura da sessão (`getSession`) não tem "plano B" se der erro, nem limite de tempo. Com internet muito ruim (sinal fraco, Wi-Fi sem saída), a renovação do login pode demorar minutos; se der erro inesperado, a tela de abertura **nunca some**. | 🔴 |
| L2 | `store.tsx` linhas 893–929 | A primeira carga dos dados não tem limite de tempo nem tratamento de erro. Conta nova (sem cópia no aparelho) com internet ruim fica no **carregando eterno**, sem o botão "Tentar de novo". As telas abertas por link (`firstSync`) também ficam em "Carregando…" para sempre. | 🔴 |
| L3 | `lib/supabase.ts` | O Supabase está sem limite de tempo nas chamadas (o padrão do supabase-js é **nenhum**, confirmado na documentação). Isso é a raiz de L1 e L2 e de vários botões que ficam "girando". | 🔴 |
| L4 | `confirmar/[token].tsx` e `agendar/[slug].tsx` | Sem internet, a cliente vê "link não encontrado" em vez de "sem conexão, tente de novo". | 🟠 |
| L5 | `biometric-lock.tsx` linha 172 | Se o leitor de digital der erro (não "cancelou", erro mesmo), não aparece a mensagem de falha. Os botões continuam lá, então não trava. | 🟢 |

### 1b. Falta de tratamento de carregamento / sem internet

O que **já está bom**: cópia local criptografada, fila de alterações offline, faixa "sem conexão",
recarga automática quando a internet volta, tela "Não foi possível carregar seus dados" com "Tentar de novo".
O que falta: os itens L1–L4 acima (limite de tempo e mensagem certa).

---

## 2. Listas e telas que se redesenham à toa

| # | Onde | O que acontece | Gravidade |
|---|------|----------------|-----------|
| R1 | `store.tsx` linha 1011 | Todos os dados do app ficam numa "caixa" única, recriada a cada mudança. Qualquer mudança pequena (ex.: começou a sincronizar, a internet oscilou) faz **todas as telas abertas** se redesenharem — as 4 abas e as janelas por baixo. | 🟠 |
| R2 | `(tabs)/clientes.tsx` linha 88 | Para cada cliente da lista, o app varre **todos** os atendimentos para achar a "última visita". Com 500 clientes e 3.000 atendimentos são milhões de contas a cada letra digitada na busca. É a tela com maior risco de engasgar em contas grandes. | 🟠 |
| R3 | `(tabs)/index.tsx` (Agenda) | Recalcula contagens de todos os atendimentos e 135 dias de calendário a cada redesenho (somando com R1, a cada sincronização). Lista de tamanho limitado, então o risco é moderado. | 🟢 |
| R4 | `services/offlineSync.ts` + `lib/secure-storage.ts` | A cada alteração, a cópia local inteira é convertida em texto e criptografada. A conversão de texto para bytes é feita letra por letra em JavaScript: em contas grandes isso **congela a tela por instantes** (o celular não responde ao toque). | 🟠 |
| R5 | Geral | Só 2 usos de memorização (`useMemo`/`memo`) no app inteiro. As linhas das listas são recriadas sempre. O NativeWind não é o problema (a documentação só alerta para `cssInterop`, que o app não usa). | 🟢 |

`FlatList` é usado corretamente em Clientes e Importar contatos; não há `ScrollView` com listas sem limite.

---

## 3. Chamadas ao Supabase e ao RevenueCat sem erro tratado / sem limite de tempo / sem plano B

| # | Onde | O que acontece | Gravidade |
|---|------|----------------|-----------|
| S1 | `lib/supabase.ts` | Sem limite de tempo em nenhuma chamada (ver L3). | 🔴 |
| S2 | `store.tsx` `ensureDefaults` (linha 683) | Conta nova: grava modelos e horário padrão sem olhar se deu erro; se cair a internet no meio, segue sem avisar. | 🟢 |
| S3 | `store.tsx` `refreshAppointment`, `refreshPackages` | Ignoram o erro (a tela só não atualiza). Aceitável. | 🟢 |
| S4 | `auth.tsx` `signUp` (linha 99) | Grava o nome do estúdio sem checar erro. O primeiro acesso refaz isso, então é baixo. | 🟢 |
| P1 | `services/revenuecat.native.ts` | Nenhum limite de tempo. Se a Play Store demorar (comum em celular com pouco sinal), o botão "Assinar"/"Restaurar" fica girando e **todos os botões de plano ficam bloqueados** até fechar o app. | 🟠 |
| P2 | `revenuecat.native.ts` | Erros de rede da loja (`NETWORK_ERROR`, `OFFLINE_CONNECTION_ERROR`, `PRODUCT_REQUEST_TIMED_OUT_ERROR`, segundo a documentação) caem na mensagem genérica; não dizem "sem internet". | 🟢 |
| P3 | `revenuecat.native.ts` `syncPlan` | Se a atualização do plano no servidor falhar, só vai para o console (não vai para o Sentry). A compra está feita, mas o plano pode demorar a aparecer sem ninguém saber por quê. | 🟠 |

---

## 4. Escutas que precisam ser desligadas (`useEffect`)

**Resultado: está em ordem.** Conferi todas:

- `onAuthStateChange` (`auth.tsx`): desligada no retorno ✅
- Volta do segundo plano (`biometric-lock.tsx`): desligada ✅
- Conexão (NetInfo, `offlineSync.ts` e store): desligadas ✅
- Notificações (`notifications.ts`): desligadas ✅
- Timer da cópia local (store): cancelado ✅
- Escuta de segundo plano em `lib/supabase.ts`: fica ligada para sempre, mas é criada uma vez só, ao abrir o app (é o que a documentação do Supabase recomenda) ✅
- 🟢 `components/toast.tsx`: o timer do aviso não é cancelado ao desmontar. Como o aviso nunca sai da tela raiz, não causa problema na prática.

---

## 5. Sentry e PostHog

| Pergunta | Resposta |
|----------|----------|
| Detecção de travamento no **Android (ANR)** está ligada? | **Sim, por padrão** (a documentação diz que a detecção de ANR do Android "fica sempre ligada"). A detecção extra pelo NDK está desligada (padrão). |
| Detecção de **App Hang no iPhone** está ligada? | **Sim, por padrão** (2 segundos). |
| Ponto cego | Essas detecções olham a parte "nativa" do celular. Se o **JavaScript** travar (ex.: R2 e R4), a tela não responde mas o Android nem sempre acusa ANR. Hoje ninguém fica sabendo. |
| Existe **Error Boundary global** no Expo Router? | **Não.** Nenhum `_layout.tsx` exporta `ErrorBoundary` e o app não usa `Sentry.wrap`. Se uma tela der erro de programação, o usuário vê a tela de erro padrão (em produção, tela branca/fechamento) e o Sentry só recebe pelo caminho genérico. A documentação do Sentry 8 oferece `Sentry.wrapExpoRouterErrorBoundary` para isso. |
| O Sentry recebe a identificação do usuário? | **Sim**: o id interno da conta (sem e-mail) e o plano. |
| O Sentry recebe a sessão do PostHog? | **Não.** Não há ligação entre os dois: no Sentry não dá para abrir "o que essa pessoa fez antes do erro" no PostHog, e vice-versa. |
| Navegação no Sentry | Sem a integração de navegação: os relatórios de desempenho não dizem em qual tela a pessoa estava. |

---

## Proposta de correções (em ordem de prioridade)

1. **Limite de tempo em tudo que vai à internet** (S1/L3): 15 s no Supabase (banco, login e funções), com mensagem "sem conexão". — resolve L1, L2 e vários "girando".
2. **Nunca ficar preso no carregando** (L1/L2): plano B na leitura da sessão e na primeira carga — se passar do tempo ou der erro, mostra "Tentar de novo".
3. **Error Boundary global** com a tela "Algo deu errado · Tentar de novo", ligado ao Sentry.
4. **Ligar PostHog ↔ Sentry**: id da sessão do PostHog como etiqueta no Sentry e o link do Sentry nos eventos de erro; integração de navegação do Sentry.
5. **RevenueCat**: limite de tempo (ex.: 30 s) com aviso "a loja não respondeu", mensagens de rede certas, e erro do `billing-sync` para o Sentry (P1–P3).
6. **Desempenho**: lista de Clientes com "última visita" calculada uma vez (R2); a caixa de dados memorizada (R1); conversão de texto mais rápida na cópia local (R4).
7. **Links públicos sem internet** mostram "sem conexão" em vez de "não encontrado" (L4).
8. **Testes**: Jest de resiliência, Playwright de caos na web e fluxo Maestro em `.maestro/`.

---

## O que foi feito (aprovado: "todas, na ordem")

| # | Correção | Onde |
|---|----------|------|
| 1 | Limite de tempo em todo o Supabase: 15 s (banco e login), 30 s (funções). Tempo esgotado não é repetido pelo supabase-js (antes um servidor pendurado levava ~1 min). | `lib/with-timeout.ts`, `lib/supabase.ts` |
| 2 | Abertura nunca presa: leitura do login com prazo de 20 s (depois usa a sessão guardada); primeira carga com plano B ("Tentar de novo"); checagem de rede com prazo de 3 s; aviso "conexão lenta" após 8 s; erro do leitor de digital tratado. | `data/auth.tsx`, `data/store.tsx`, `services/offlineSync.ts`, `app/_layout.tsx`, `lib/biometrics.ts` |
| 3 | Error Boundary global ("Algo deu errado nesta tela · Tentar de novo"), ligado ao Sentry com a rota. | `components/error-fallback.tsx`, `app/_layout.tsx` |
| 4 | PostHog ↔ Sentry: etiqueta `posthog_session_id` em todo erro do Sentry; evento `app_error` com `sentry_event_id` no PostHog; nome da tela no Sentry (`expoRouterIntegration`). | `services/telemetry.ts` |
| 5 | RevenueCat: prazo de 20 s (45 s para restaurar) em tudo menos a tela de pagamento; mensagens em português por código de erro; falha do `billing-sync` vai para o Sentry. | `services/revenuecat.native.ts`, `lib/billing-errors.ts`, `app/ajustes/assinatura.tsx` |
| 6 | Desempenho: navegar não redesenha mais todas as telas; "última visita" numa passada só; contas da Agenda memorizadas; conversão da cópia local muito mais rápida. | `data/store.tsx`, `app/(tabs)/clientes.tsx`, `lib/recall.ts`, `app/(tabs)/index.tsx`, `lib/secure-storage.ts` |
| 7 | Links públicos sem internet: "Sem conexão com a internet · Tentar de novo". | `components/connection-error.tsx`, `app/agendar/[slug].tsx`, `app/confirmar/[token].tsx` |
| 8 | Testes: Jest de resiliência (CT-RES-01 a 22), Playwright de caos na web (`e2e/`), Maestro CT-E2E-04 e CT-E2E-05 (`.maestro/`). | `__tests__/`, `e2e/`, `playwright.config.ts`, `.maestro/` |

## Resultados dos testes (12/12/2026)

| Teste | Onde rodou | Resultado |
|-------|------------|-----------|
| Jest de resiliência (CT-RES-01 a 22) + testes antigos | computador | 150 de 150 passaram |
| Playwright público (5 testes) | Chrome, versão web | 5 de 5 passaram |
| Playwright logado (5 testes: 60 trocas de aba, busca, "Novo agendamento" 5 vezes, modo offline, recarregar 5 vezes) | Chrome, conta "QA Estúdio" | 5 de 5 passaram |
| Maestro CT-E2E-04 (abas, segundo plano 5 vezes, formulário, busca, "Novo agendamento", modo avião) | emulador Android (Android Studio) com Expo Go | passou do começo ao fim, sem tela de erro |
| CT-E2E-05: abrir o app **instalado** já em modo avião, depois reconectar | celular Android, build de teste do EAS (perfil preview, APK), conta "QA Estúdio" | passou (feito à mão): abriu na Agenda com os dados do celular e voltou ao normal ao reconectar |

Ajustes feitos nos próprios testes (o app estava certo):
- Playwright: depois do 1º toque em "Novo agendamento" a janela cobre o botão; os toques seguintes têm prazo curto, e o teste confere que abre uma janela só.
- Maestro: no Expo Go do Android, `launchApp` abre a tela inicial do Expo Go; a volta do segundo plano é feita pelo link do projeto.

Observação baixa: no modo de desenvolvimento, sem internet, o PostHog mostra um aviso vermelho ("Error while flushing PostHog").
Não aparece para a pessoa no app instalado e os dados são enviados quando a conexão volta.

Nada pendente: todos os testes desta auditoria foram feitos.
