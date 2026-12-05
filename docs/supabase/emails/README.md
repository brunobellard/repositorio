# E-mails de login (Supabase Auth) em português

Onde colar: Supabase > **Authentication > Emails** (aba Templates). Em cada modelo, troque o **Subject** e cole
o arquivo inteiro no **Body** (aba Source), depois **Save changes**.

| Modelo no Supabase | Assunto (Subject) | Arquivo |
|---|---|---|
| Reset password | Bellaflow: crie uma nova senha | [redefinir-senha.html](redefinir-senha.html) |
| Confirm sign up | Bellaflow: confirme seu e-mail | [confirmar-cadastro.html](confirmar-cadastro.html) |
| Change email address | Bellaflow: confirme a troca de e-mail | [trocar-email.html](trocar-email.html) |

Os outros (Invite user, Magic link, Reauthentication) o app não usa hoje; podem ficar como estão.

Cuidados:
- Não apague `{{ .SiteURL }}`, `{{ .TokenHash }}`, `{{ .ConfirmationURL }}`, `{{ .Email }}` nem `{{ .NewEmail }}`:
  o Supabase troca pelo endereço, pelo código do link e pelos e-mails.
- Redefinir senha e confirmar cadastro levam direto ao nosso site (`{{ .SiteURL }}/redefinir-senha` e
  `/confirmar-email`), sem passar pelo endereço do Supabase: link no mesmo domínio do site ajuda a não cair no spam.
  Por isso o **Site URL** (Authentication > URL Configuration) precisa ser `https://bellaflow.expo.app`, e a versão
  do site com a página `/confirmar-email` precisa estar publicada antes de colar estes modelos.
- O remetente continua "Supabase Auth" até configurar um SMTP próprio (Authentication > Emails > SMTP Settings).
  Sem SMTP próprio o Supabase também limita o envio a poucos e-mails por hora.
