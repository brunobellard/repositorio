-- =====================================================================
-- Bellaflow — Upload de logo: só imagens de até 2 MB
--
-- Como aplicar: Supabase Dashboard > SQL Editor > colar e executar.
-- Pode ser executado mais de uma vez sem problema.
--
-- Antes, o bucket "logos" aceitava qualquer arquivo, de qualquer tamanho
-- (cada conta só grava na própria pasta, mas podia subir um vídeo ou um
-- executável). Agora o próprio Storage recusa o que não for PNG, JPG ou WEBP
-- e o que passar de 2 MB. Os logos já enviados não mudam.
-- =====================================================================

update storage.buckets
   set file_size_limit = 2 * 1024 * 1024,
       allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']
 where id = 'logos';

-- Conferência: deve mostrar 2097152 e os três tipos
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'logos';
