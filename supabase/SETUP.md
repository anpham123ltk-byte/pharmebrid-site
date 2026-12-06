# Supabase setup

1. Create a Supabase project.
2. In **SQL Editor**, run [`schema.sql`](./schema.sql). It enables RLS for
   `posts` and `admin_users` and installs the post and image-storage policies.
   For an existing project, run [`add-content-type.sql`](./add-content-type.sql)
   to add the content type field; existing posts default to articles. You can
   also rerun `schema.sql`.
3. In **Authentication → Users**, create the admin user with an email and password.
   Keep public sign-ups disabled; only accounts allowlisted in `admin_users` can
   manage posts.
4. Copy that user's UUID and add it to the allowlist by running:

   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-THE-ADMIN-USER-UUID-HERE');
   ```

5. Copy the project URL and publishable key from **Project Settings → API**.
   For local development, put them in `.env.local` using the variable names in
   [`.env.example`](../.env.example).
6. For GitHub Pages, add repository **Actions secrets** named
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
7. Deploy the site. Open `admin.html`, sign in with the admin account, choose
   whether to publish an article or product, and publish it. Only published
   content appears on its public page.

The website's HTML and JavaScript are public. Admin UI checks are not an access
control boundary; the RLS policies in `schema.sql` enforce who can read drafts
or write posts and images. The publishable key is intended for browser use and
is restricted by those policies. Never put a Supabase `service_role` or secret
key in this website, GitHub Pages, or a `VITE_` variable.
