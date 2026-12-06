create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  content_type text not null default 'article',
  title text not null,
  slug text not null unique,
  excerpt text not null default '',
  body text not null,
  cover_image_path text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_posts_have_date check (not is_published or published_at is not null)
);

alter table public.posts
add column if not exists content_type text not null default 'article';

alter table public.posts
drop constraint if exists posts_content_type_check;

alter table public.posts
add constraint posts_content_type_check
check (content_type in ('article', 'product'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.posts enable row level security;

revoke all on table public.admin_users from public, anon, authenticated;
grant select on table public.admin_users to authenticated;
revoke all on table public.posts from public, anon, authenticated;
grant select on table public.posts to anon, authenticated;
grant insert, update, delete on table public.posts to authenticated;

drop policy if exists "Admins can check their own access" on public.admin_users;
create policy "Admins can check their own access"
on public.admin_users
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Public can read published posts and admins can read all" on public.posts;
create policy "Public can read published posts and admins can read all"
on public.posts
for select
to anon, authenticated
using (is_published or (select public.is_admin()));

drop policy if exists "Admins can create posts" on public.posts;
create policy "Admins can create posts"
on public.posts
for insert
to authenticated
with check ((select public.is_admin()));

drop policy if exists "Admins can update posts" on public.posts;
create policy "Admins can update posts"
on public.posts
for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins can delete posts" on public.posts;
create policy "Admins can delete posts"
on public.posts
for delete
to authenticated
using ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'article-images',
  'article-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload article images" on storage.objects;
create policy "Admins can upload article images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'article-images' and (select public.is_admin()));

drop policy if exists "Admins can update article images" on storage.objects;
create policy "Admins can update article images"
on storage.objects
for update
to authenticated
using (bucket_id = 'article-images' and (select public.is_admin()))
with check (bucket_id = 'article-images' and (select public.is_admin()));

drop policy if exists "Admins can delete article images" on storage.objects;
create policy "Admins can delete article images"
on storage.objects
for delete
to authenticated
using (bucket_id = 'article-images' and (select public.is_admin()));
