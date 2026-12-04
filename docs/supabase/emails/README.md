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
- Não apague `{{ .ConfirmationURL }}`, `{{ .Email }}` nem `{{ .NewEmail }}`: o Supabase troca pelo link e pelos e-mails.
- O remetente continua "Supabase Auth" até configurar um SMTP próprio (Authentication > Emails > SMTP Settings).
  Sem SMTP próprio o Supabase também limita o envio a poucos e-mails por hora.
