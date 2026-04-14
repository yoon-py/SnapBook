create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  author text not null,
  category text not null,
  description text not null,
  cover_image_path text,
  theme_json jsonb not null,
  content_mode text not null default 'insight' check (content_mode in ('insight', 'novel')),
  status text not null default 'published' check (status = 'published'),
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  slug text not null,
  title text not null,
  duration_min integer not null default 4,
  thumbnail_path text,
  status text not null default 'published' check (status = 'published'),
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (book_id, slug)
);

create table if not exists public.idea_pages (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas(id) on delete cascade,
  type text not null check (type in ('story', 'storyWithImage', 'recap', 'question', 'answer')),
  sort_order integer not null default 0,
  kicker text,
  title text,
  body text,
  image_path text,
  bullets_json jsonb,
  question text,
  choices_json jsonb,
  correct_choice integer,
  explanation text,
  cta_label text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists books_status_sort_idx on public.books(status, sort_order);
create index if not exists ideas_book_sort_idx on public.ideas(book_id, sort_order);
create index if not exists ideas_status_idx on public.ideas(status);
create index if not exists idea_pages_idea_sort_idx on public.idea_pages(idea_id, sort_order);

drop trigger if exists set_books_updated_at on public.books;
create trigger set_books_updated_at
before update on public.books
for each row execute function public.set_updated_at();

drop trigger if exists set_ideas_updated_at on public.ideas;
create trigger set_ideas_updated_at
before update on public.ideas
for each row execute function public.set_updated_at();

drop trigger if exists set_idea_pages_updated_at on public.idea_pages;
create trigger set_idea_pages_updated_at
before update on public.idea_pages
for each row execute function public.set_updated_at();

alter table public.books enable row level security;
alter table public.ideas enable row level security;
alter table public.idea_pages enable row level security;

drop policy if exists "Published books are readable" on public.books;
create policy "Published books are readable"
on public.books
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "Published ideas are readable" on public.ideas;
create policy "Published ideas are readable"
on public.ideas
for select
to anon, authenticated
using (
  status = 'published'
  and exists (
    select 1
    from public.books
    where books.id = ideas.book_id
      and books.status = 'published'
  )
);

drop policy if exists "Pages of published ideas are readable" on public.idea_pages;
create policy "Pages of published ideas are readable"
on public.idea_pages
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.ideas
    join public.books on books.id = ideas.book_id
    where ideas.id = idea_pages.idea_id
      and ideas.status = 'published'
      and books.status = 'published'
  )
);

insert into storage.buckets (id, name, public)
values ('shortbook-assets', 'shortbook-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public read for shortbook assets" on storage.objects;
create policy "Public read for shortbook assets"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'shortbook-assets');
