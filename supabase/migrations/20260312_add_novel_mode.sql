alter table public.books
  alter column subtitle drop not null;

alter table public.books
  add column if not exists content_mode text;

update public.books
set content_mode = 'insight'
where content_mode is null;

alter table public.books
  alter column content_mode set default 'insight';

alter table public.books
  drop constraint if exists books_content_mode_check;

alter table public.books
  add constraint books_content_mode_check
  check (content_mode in ('insight', 'novel'));

alter table public.books
  alter column content_mode set not null;
