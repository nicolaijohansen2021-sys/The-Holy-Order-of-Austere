# The Holy Order of Austere

A modern community website built with React, Vite, Supabase, and Render.

## Run locally

1. Install Node.js (LTS).
2. Clone this repository.
3. Install dependencies:

   `npm install`

4. Copy `.env.example` to `.env` and fill in your Supabase project URL and publishable key.
5. Start the development server:

   `npm run dev`

## Supabase setup

1. Create a project at https://supabase.com.
2. Open the SQL Editor.
3. Run the contents of `supabase/schema.sql`.
4. In Authentication settings, configure your site URL and allowed redirect URLs for local development and your deployed Render domain.
5. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your local `.env` file.

The publishable/anon key is intended for use in a browser when Row Level Security is enabled. Never put a Supabase service-role or secret key in frontend code or Vite environment variables.

## Make the first administrator

1. Register your own account through the website after Supabase is connected.
2. In Supabase, open Authentication → Users and copy your user UUID.
3. In SQL Editor, run:

   `update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';`

Only trusted project owners should promote accounts. Do not let members set their own role.

## Deploy on Render

Create a **Static Site** in Render and connect this GitHub repository.

- Build command: `npm install && npm run build`
- Publish directory: `dist`

Add these environment variables in Render:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

For a single-page app, add a Render rewrite rule:

- Source: `/*`
- Destination: `/index.html`
- Action: `Rewrite`

After deployment, add your Render URL to Supabase Authentication → URL Configuration → Site URL and Redirect URLs.

## Current starter features

- Responsive community landing page and principles page
- Signup and login UI backed by Supabase Auth
- Member dashboard and community post creation
- Admin-only moderation interface (requires manually assigning the admin role)
- Supabase SQL schema with row-level security

This is a starter application. Add moderation audit logs, reporting, rate limits, email flows, and further security review before opening it to a large public community.
