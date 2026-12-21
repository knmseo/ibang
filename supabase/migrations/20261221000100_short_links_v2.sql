-- 짧은 주소 v2: 코드 6자(base62) · 압축한 암호문(최대 16,000자). 예전 22자 코드와 v1 암호문은 그대로 읽힘.
begin;
alter table public.ibang_links drop constraint if exists ibang_links_code_check;
alter table public.ibang_links drop constraint if exists ibang_links_payload_check;
alter table public.ibang_links add constraint ibang_links_code_check
  check (code ~ '^[A-Za-z0-9]{6}$' or code ~ '^[A-Za-z0-9_-]{22}$');
alter table public.ibang_links add constraint ibang_links_payload_check
  check (octet_length(payload) <= 16000 and (payload ~ '^2\.[01]\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,}$' or payload ~ '^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,}$'));
commit;
