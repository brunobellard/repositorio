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
| Site | https://projeto-app-beleza.expo.app |
| Política de privacidade | https://projeto-app-beleza.expo.app/privacidade |
| Exclusão de conta (URL) | https://projeto-app-beleza.expo.app/excluir-conta |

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

Comece grátis. Seus dados são seus: você pode exportar ou excluir sua conta quando quiser.
```

---

## 2. Imagens da ficha

| Item | Tamanho | Situação |
|---|---|---|
| Ícone | 512×512 PNG, até 1 MB | gerar a partir de `assets/images/icon.png` |
| Imagem de destaque | 1024×500 PNG/JPG | **a criar** (logo + frase "Agenda, clientes e financeiro do seu estúdio") |
| Capturas do celular | mín. 2, ideal 4–8, proporção 9:16, lado entre 320 e 3840 px | **a capturar** numa conta com dados de exemplo |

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
seção 2). A permissão de escrever nos contatos está bloqueada no app.

---

## 4. Segurança dos dados

Respostas gerais:

| Pergunta | Resposta |
|---|---|
| O app coleta ou compartilha dados do usuário? | **Sim** |
| Todos os dados são criptografados em trânsito? | **Sim** (HTTPS em tudo) |
| O usuário pode pedir a exclusão dos dados? | **Sim**, no app e em https://projeto-app-beleza.expo.app/excluir-conta |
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
3. Conta **pessoal**: fazer o **teste fechado com 12 testadores por 14 dias** antes de pedir produção.
   Conta de **organização** (DataCore Solutions, com D-U-N-S): pode ir direto para produção.
4. Em **Produção**, criar uma versão com o mesmo `.aab` e enviar para revisão.

Depois do primeiro envio manual, os próximos podem sair pelo terminal com `eas submit`
(precisa de uma chave de conta de serviço do Google Cloud, criada no Play Console).

### Antes de ativar as assinaturas
Hoje o botão "Assinar" só mostra "em breve". Quando a cobrança for ativada, o Google exige que
assinaturas de recursos do app vendidas **dentro do app Android** usem o **Google Play Billing**
(no código já existe a opção RevenueCat em `src/services/billing.ts`). Cobrar por Pix/cartão
dentro do app Android, por fora da Play Store, viola a política e pode tirar o app da loja.
