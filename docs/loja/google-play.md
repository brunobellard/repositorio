# Google Play: o que preencher no Play Console

Material para copiar e colar ao criar o Bellaflow no Google Play Console.
Tudo foi conferido no código em 04/12/2026 (commit do app `com.datacoresolutions.bellaflow`).
Se o app mudar (novo dado coletado, nova permissão), atualize a seção "Segurança dos dados".

---

## 1. Detalhes do app

| Campo | Valor |
|---|---|
| Nome do app (até 30) | **Bellaflow: Agenda de Beleza** (27) |
| Idioma padrão | Português (Brasil) – pt-BR |
| App ou jogo | App |
| Gratuito ou pago | Gratuito (as assinaturas ainda não estão ativas) |
| Categoria | **Empresas** (Business) |
| Tags sugeridas | Agenda, Agendamento, Salão de beleza, Gestão de negócios |
| E-mail de contato | contato@datacoresolutions.com.br |
| Site | https://bellaflow.expo.app |
| Política de privacidade | https://bellaflow.expo.app/privacidade |
| Exclusão de conta (URL) | https://bellaflow.expo.app/excluir-conta |

### Descrição curta (até 80)

```
Agenda, clientes e financeiro do seu estúdio de beleza, tudo num só app.
```
(72 caracteres)

### Descrição completa (até 4.000)

```
O Bellaflow organiza o dia a dia de quem trabalha com beleza: manicure, designer de sobrancelhas, lash designer, cabeleireira, esteticista e outros profissionais que atendem no estúdio ou a domicílio.

AGENDA DO JEITO QUE VOCÊ TRABALHA
• Visão do dia, da semana em grade (7 colunas) e do mês
• Respeita seu horário de funcionamento, pausa para o almoço e folgas
• Avisa antes de marcar fora do expediente, sem travar sua agenda
• Agendamentos que se repetem: semanal, quinzenal, mensal, personalizado ou sem data para acabar
• Atendimento a domicílio com tempo de deslocamento e taxa por bairro

SUAS CLIENTES EM UM SÓ LUGAR
• Ficha com histórico, anotações técnicas e aniversário
• Importe clientes direto dos contatos do celular, escolhendo quem entra
• Lista de quem está sumida há muito tempo, para você chamar de volta
• Aniversariantes do mês com mensagem pronta

LINK DE AGENDAMENTO ONLINE
• Sua cliente escolhe o serviço e o horário livre pelo seu link, 24 horas por dia
• Você recebe o pedido e confirma com um toque
• Confirmação e lembrete pelo WhatsApp com link para a cliente confirmar ou cancelar

PACOTES E FINANCEIRO
• Venda pacotes de sessões, com um ou mais serviços e desconto em % ou R$
• O app controla as sessões usadas e as que faltam agendar
• Receitas, despesas e taxas da maquininha descontadas automaticamente
• Recibo para enviar pelo WhatsApp
• Exporte clientes e financeiro em planilha ou PDF

FEITO PARA O CELULAR
• Funciona sem internet: a agenda abre mesmo no modo avião
• Login por digital ou Face ID
• Seus dados e o login ficam criptografados no aparelho

Comece grátis. Seus dados são seus: você pode excluir sua conta quando quiser.
```

---

## 2. Imagens da ficha

| Item | Tamanho | Situação |
|---|---|---|
| Ícone | 512×512 PNG, até 1 MB | pronto: [imagens/icone-512.png](imagens/icone-512.png) |
| Imagem de destaque | 1024×500 PNG/JPG | pronta: [imagens/destaque-1024x500.png](imagens/destaque-1024x500.png) (fonte editável em `imagens/destaque.html`) |
| Capturas do celular | mín. 2, ideal 4–8, proporção 9:16, lado entre 320 e 3840 px | prontas (1080×1920): [imagens/capturas](imagens/capturas), na ordem dos nomes |

Telas sugeridas para as capturas, nesta ordem:
1. Agenda do dia com atendimentos
2. Agenda em grade semanal
3. Link de agendamento online (visão da cliente)
4. Ficha da cliente com histórico
5. Venda de pacote
6. Financeiro do mês

Use uma conta de teste com **"Carregar dados de exemplo"** (Ajustes). Nunca use dados de clientes reais.

---

## 3. Conteúdo do app (formulários obrigatórios)

### Acesso ao app
Marcar: **"Todas ou algumas funcionalidades exigem acesso restrito"** e informar:

```
Nome: Conta de revisão
Usuário: <e-mail da conta de teste>
Senha: <senha da conta de teste>
Instruções: Entre com a conta acima. A agenda, as clientes e o financeiro já têm dados de exemplo. O link público de agendamento abre em Ajustes > Dados do estúdio > Link de agendamento.
```

Crie uma conta só para a revisão do Google (nunca a sua conta real), carregue os dados de exemplo e
deixe-a no plano com o período de teste ativo, para todas as telas abrirem.
**A senha vai só no Play Console, nunca neste arquivo (o repositório é público).**

### Anúncios
**Não**, o app não tem anúncios.

### Classificação de conteúdo (questionário IARC)
Categoria: **Utilitários, produtividade, comunicação ou outro**. Responder **Não** a violência, sexo,
linguagem imprópria, drogas, jogos de azar e conteúdo gerado por usuários compartilhado publicamente.
Pergunta sobre "usuários podem interagir/trocar informações": **Não** (o app não tem chat entre usuários;
o WhatsApp abre no app do próprio aparelho). Resultado esperado: **Livre**.

### Público-alvo
Faixa etária: **18 anos ou mais**. O app não é destinado a crianças.

### Apps de notícias, governo, saúde e finanças
- Notícias: **Não**
- Governo: **Não**
- Recursos financeiros: **"Meu app não oferece recursos financeiros"** (o financeiro é só controle interno do estúdio; o app não movimenta dinheiro nem dá crédito)
- Saúde: **Não** é um app de saúde

### Permissões sensíveis
O app pede **Contatos (READ_CONTACTS)**, que não é uma permissão restrita do Google Play (não exige
formulário próprio), mas precisa aparecer na "Segurança dos dados" e na Política de Privacidade (já está,
seção 2). A permissão de escrever nos contatos está bloqueada no app, assim como "sobrepor a outros apps"
(`SYSTEM_ALERT_WINDOW`, que vem por padrão do React Native e o app não usa).

---

## 4. Segurança dos dados

Respostas gerais:

| Pergunta | Resposta |
|---|---|
| O app coleta ou compartilha dados do usuário? | **Sim** |
| Todos os dados são criptografados em trânsito? | **Sim** (HTTPS em tudo) |
| O usuário pode pedir a exclusão dos dados? | **Sim**, no app e em https://bellaflow.expo.app/excluir-conta |
| Os dados são compartilhados com terceiros? | **Não** (Supabase, Expo, Sentry e PostHog são prestadores de serviço que tratam os dados em nosso nome; pela definição do Google, isso não conta como compartilhamento) |

Dados coletados (marcar **Coletado**, **não compartilhado**):

| Tipo no formulário | O que é no Bellaflow | Obrigatório? | Finalidade |
|---|---|---|---|
| Informações pessoais › Nome | nome da profissional e das clientes | Obrigatório | Funcionalidade do app, Gerenciamento da conta |
| Informações pessoais › Endereço de e-mail | login e e-mail das clientes | Obrigatório | Funcionalidade do app, Gerenciamento da conta |
| Informações pessoais › IDs de usuário | código interno da conta (também enviado ao PostHog e ao Sentry) | Obrigatório | Funcionalidade do app, Análise |
| Informações pessoais › Endereço | endereço do estúdio e das clientes (domicílio) | Opcional | Funcionalidade do app |
| Informações pessoais › Número de telefone | telefone do estúdio e WhatsApp das clientes | Opcional | Funcionalidade do app |
| Informações pessoais › Outras informações | CPF/CNPJ do estúdio, data de nascimento das clientes | Opcional | Funcionalidade do app |
| Informações financeiras › Outras informações financeiras | valores de atendimentos, pacotes, receitas e despesas | Opcional | Funcionalidade do app |
| Saúde e condicionamento físico › Informações de saúde | anotações técnicas que podem conter alergias ou sensibilidades | Opcional | Funcionalidade do app |
| Fotos e vídeos › Fotos | logo do estúdio | Opcional | Funcionalidade do app |
| Contatos › Contatos | só os contatos que a profissional escolhe importar | Opcional | Funcionalidade do app |
| Atividade no app › Interações com o app | telas e ações usadas (PostHog e banco próprio) | Obrigatório | Análise |
| Atividade no app › Outro conteúdo gerado pelo usuário | observações dos agendamentos e modelos de mensagem | Opcional | Funcionalidade do app |
| Informações e desempenho do app › Registros de falhas | relatórios de erro (Sentry) | Obrigatório | Análise, Funcionalidade do app |
| Informações e desempenho do app › Diagnóstico | tempo de abertura das telas e chamadas (Sentry) | Obrigatório | Análise |
| IDs de dispositivo ou outros IDs | token de notificação (push), quando ativado | Opcional | Funcionalidade do app |

**Não coletado:** localização (precisa ou aproximada), mensagens (SMS/e-mail), arquivos e documentos,
agenda (calendário), áudio, navegação na web, apps instalados, dados biométricos (a digital/Face ID
fica só no sistema do aparelho).

Para cada item, o formulário pergunta se é **processado de forma temporária**: responder **Não**
(os dados ficam guardados na conta), exceto os contatos **não escolhidos**, que nunca saem do aparelho
e por isso não entram na declaração.

---

## 5. Envio e testes

1. Gerar o arquivo da loja:
   ```powershell
   npx.cmd eas-cli@latest build --platform android --profile production
   ```
2. Baixar o `.aab` no EAS e subir em **Teste > Teste interno** no Play Console.
3. A conta do Play Console é de **organização** (DataCore Solutions): sem o teste fechado de 12 testadores
   por 14 dias (exigido só de contas pessoais), dá para ir do teste interno direto para a produção.
   Para isso a conta precisa do **D-U-N-S** (grátis, até 30 dias úteis):
   - Veja se a empresa já tem: https://my.dnb.com/lookup. Se não, peça em https://www.dnb.com/duns/get-a-duns.html
     ("I have an International-based business") ou pelo representante no Brasil, https://www.cialdnb.com/pt-br/contato/
   - Razão social e endereço precisam ser **idênticos** no cartão CNPJ, na D&B e no perfil de pagamentos de
     organização do Google.
   - O Google pede ainda: documento do responsável, site, e-mail e telefone verificados (e-mail do domínio da
     empresa, não Gmail; aparece na loja).
   - Se a conta foi criada como pessoal, ela vira organização ao criar um perfil de pagamentos do tipo
     organização e vinculá-lo ao Play Console (o contrário não existe).
4. **Antes de liberar para o público:** configurar um SMTP próprio no Supabase (Authentication > Emails >
   Set up SMTP, por exemplo com o Resend) e colar os e-mails em português de
   [docs/supabase/emails](../supabase/emails/README.md). O envio padrão do Supabase manda poucos e-mails por hora,
   e sem ele a confirmação de cadastro e o "Esqueci minha senha" falham.
5. Em **Produção**, criar uma versão com o mesmo `.aab` e enviar para revisão.

Depois do primeiro envio manual, os próximos podem sair pelo terminal com `eas submit`
(precisa de uma chave de conta de serviço do Google Cloud, criada no Play Console).

---

## 6. Assinaturas (Google Play Billing + RevenueCat)

No app Android, a assinatura é cobrada pelo **Google Play Billing** (exigência do Google; cobrar por
Pix/cartão por fora, dentro do app Android, pode tirar o app da loja). O RevenueCat confere a compra
com o Google e avisa o nosso servidor. Na web, a assinatura continua "em breve".

Como funciona no código:
- `src/services/revenuecat.native.ts`: compra, troca de plano, "Restaurar compras" e "Gerenciar assinatura".
- `supabase/functions/billing-sync`: grava `plan_tier`, `subscription_status` e `billing_cycle` no perfil.
  Chamada pelo app depois da compra e pelo webhook do RevenueCat (renovação, cancelamento, falha de pagamento).
  O plano nunca vem do app: a função pergunta ao RevenueCat.
- Sem a variável `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`, o botão continua "em breve".

### Passo a passo (nesta ordem)

Enquanto a conta do Play Console não existe (esperando o D-U-N-S), dá para adiantar os passos **4, 8 e 9** —
**feitos em 05/12/2026** (webhook de teste respondeu 200 e a `sk_` foi aceita pelo RevenueCat).
Não faça ainda o passo 10: com a chave `goog_` no app e sem assinaturas no Google, o botão de assinar mostraria
"ainda não está disponível na Play Store".

1. **Perfil de pagamentos** — Play Console > Configuração > Perfil de pagamentos: dados da DataCore
   Solutions (CNPJ) e conta bancária.
2. **Build com a cobrança** — gerar um `.aab` novo (o SDK de compras já vem nele) e enviar ao **Teste interno**.
   O Google só libera criar assinaturas depois que existe um build com a permissão de cobrança.
3. **Criar as assinaturas** — Play Console > Monetizar > Produtos > Assinaturas. Os ids precisam ser exatamente estes:

   | ID da assinatura | Base plan `mensal` (renova a cada mês) | Base plan `anual` (renova a cada ano) |
   |---|---|---|
   | `basico` | R$ 9,90 | R$ 99,00 |
   | `intermediario` | R$ 19,90 | R$ 199,00 |
   | `empresarial` | R$ 49,90 | R$ 499,00 |

   **Por enquanto, crie só `basico` e `intermediario`**: o Empresarial está "em breve" no app
   (`comingSoon` em `src/constants/plans.ts`). Crie `empresarial` quando ele for lançado.
   Ative os base plans. Não crie oferta de teste grátis no Google (o teste de 14 dias já é do próprio app).
   Em cada base plan, deixe "Período de carência" ligado (padrão), para quem tiver falha no cartão não perder
   o plano na hora.
4. ✅ **Conta no RevenueCat** (feito) — criar o projeto "Bellaflow" e adicionar o app **Google Play** com o pacote
   `com.datacoresolutions.bellaflow`.
5. **Ligar o RevenueCat ao Google** — seguir o guia do RevenueCat "Google Play service credentials":
   criar uma conta de serviço no Google Cloud, dar acesso a ela no Play Console (Usuários e permissões:
   ver dados financeiros e gerenciar pedidos e assinaturas) e enviar o JSON dela ao RevenueCat.
   **Esse JSON é segredo: nunca no repositório.** Pode levar até 36 h para o Google liberar o acesso.
6. **Notificações do Google** — no RevenueCat, app Google Play > "Google developer notifications": ele mostra
   um tópico do Pub/Sub; colar esse tópico no Play Console > Monetizar > Configuração de monetização >
   Notificações do desenvolvedor em tempo real.
7. **Produtos no RevenueCat** — Product catalog > Products > importar os 6 produtos do Google
   (`basico:mensal`, `basico:anual`, ...). Entitlements e Offerings são opcionais (o app compra pelo id).
8. ✅ **Função no Supabase** (feito) — publicar e guardar os segredos (pelo terminal, logado no Supabase CLI):
   ```powershell
   npx.cmd supabase functions deploy billing-sync --no-verify-jwt
   npx.cmd supabase secrets set REVENUECAT_SECRET_KEY=sk_... REVENUECAT_WEBHOOK_SECRET=<texto aleatório longo>
   ```
   A `sk_` sai do RevenueCat (Project settings > API keys > Secret API keys, versão v1).
   **Nunca** coloque a `sk_` no app, no `.env.local` ou no repositório.
9. ✅ **Webhook** (feito) — RevenueCat > Integrations > Webhooks: URL
   `https://<projeto>.supabase.co/functions/v1/billing-sync` e, em Authorization header,
   `Bearer <o mesmo REVENUECAT_WEBHOOK_SECRET>`. Enviar o evento de teste: deve responder 200.
10. **Chave pública no app** — RevenueCat > API keys > chave pública do app Google Play (`goog_...`):
    colocar em `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` no `.env.local` **e** nas variáveis do EAS
    (ambientes preview e production), e gerar um build novo.
11. **Testar** — no Play Console > Configuração > Teste de licença, adicionar seu e-mail Google. Com o app
    instalado pelo Teste interno, assinar: o Google não cobra de testadores de licença e as renovações
    ficam aceleradas (o mensal renova em 5 minutos). Conferir no app que o plano mudou e no RevenueCat que a compra apareceu.

### Segurança dos dados (acrescentar quando a cobrança for ligada)
| Tipo no formulário | O que é | Obrigatório? | Finalidade |
|---|---|---|---|
| Informações financeiras › Histórico de compras | assinaturas compradas (RevenueCat) | Opcional | Funcionalidade do app, Gerenciamento da conta |
