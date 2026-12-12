# MS Production — React, TypeScript, Node.js, and Cloudflare R2

The home page, portfolio, and admin UI are React components written in TSX. Node.js serves the production app and the authenticated R2 media API. Supabase remains the database and admin authentication provider.

## Run locally

Requirements: Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

The dev command starts the Node API and Vite together. Open the local URL printed by Vite.

## Supabase connection

The local `.env` is configured with the supplied Project URL and public publishable key. It is ignored by Git. On a fresh checkout, copy `.env.example` to `.env` and fill in `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (a legacy anon key is also accepted).

Run `supabase/setup.sql` in the Supabase SQL Editor to create the portfolio, settings, services, enquiries, and admin tables/functions. Then create an Auth user and add that user to `public.ms_admins` as described at the end of the SQL file. The Node upload API checks `ms_is_admin` before accepting R2 writes or deletes.

For an existing project that needs the image upload column, run `supabase/add-image-support.sql` in the Supabase SQL Editor.

## Cloudflare R2 video storage

New videos, images and generated video thumbnails are uploaded to R2 through the Node server. Supabase continues to store their metadata. Existing Supabase Storage paths remain readable and removable. The setup SQL adds `image_path` to the media table; rerun it in Supabase before saving uploaded images.

Create an R2 bucket and an R2 S3 API token restricted to that bucket with object read/write access. Add these values to the R2 lines in `.env`:

- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_PUBLIC_URL`

Enable public reads for the bucket using a custom domain or the development `r2.dev` URL, then set that base URL as `R2_PUBLIC_URL`. R2 buckets are private by default; public access must be enabled. The included `r2-cors-policy.json` is for public media reads and thumbnail frame capture; apply it under the bucket's CORS settings.

The server keeps R2 credentials private, validates the admin session against Supabase, and streams new uploads through Node with a 5 GiB per-file limit (R2's single-PUT maximum). Larger files require multipart uploads. Do not put R2 secrets in the browser config or share them in chat.

## Production server

```bash
npm run build
npm start
```

Set `PORT` to change the default port (`3000`).

## Project files

- `src/HomePage.tsx` — home page
- `src/PortfolioPage.tsx` — portfolio page
- `src/AdminPage.tsx` — admin interface
- `server.js` — Node.js production server, Supabase config, and R2 API
- `public/admin/admin-api.js` — admin upload and delete client
- `public/assets/` — shared images, CSS, and content scripts
- `supabase/setup.sql` — Supabase database and legacy storage setup
- `r2-cors-policy.json` — public media CORS policy
- `migration-source/` — archived copies of the former HTML templates
