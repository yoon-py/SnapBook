alter table public.idea_pages
add column if not exists source_refs_json jsonb;

alter table public.idea_pages
drop constraint if exists idea_pages_type_check;

alter table public.idea_pages
add constraint idea_pages_type_check
check (
  type in (
    'story',
    'storyWithImage',
    'recap',
    'quizQuestion',
    'quizFeedback',
    'completion',
    'question',
    'answer'
  )
);
