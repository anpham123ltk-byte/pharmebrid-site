alter table public.posts
add column if not exists content_type text not null default 'article';

update public.posts
set content_type = 'article'
where content_type is null;

alter table public.posts
alter column content_type set default 'article',
alter column content_type set not null;

alter table public.posts
drop constraint if exists posts_content_type_check;

alter table public.posts
add constraint posts_content_type_check
check (content_type in ('article', 'product'));

notify pgrst, 'reload schema';
