alter table public.posts
add column if not exists content_type text not null default 'article';

alter table public.posts
drop constraint if exists posts_content_type_check;

alter table public.posts
add constraint posts_content_type_check
check (content_type in ('article', 'product'));
