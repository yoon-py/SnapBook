update public.books
set status = 'published'
where status <> 'published';

update public.ideas
set status = 'published'
where status <> 'published';

alter table public.books
  alter column status set default 'published';

alter table public.ideas
  alter column status set default 'published';

alter table public.books
  drop constraint if exists books_status_check;

alter table public.ideas
  drop constraint if exists ideas_status_check;

alter table public.books
  add constraint books_status_check
  check (status = 'published');

alter table public.ideas
  add constraint ideas_status_check
  check (status = 'published');
