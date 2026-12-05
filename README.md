# Portyfolio

Portyfolio is a multi-site portfolio builder. A user owns one account and can
create as many portfolio sites as needed, each with its own public address,
content, theme, font, profile image, and résumé.

Published sites use:

```text
https://your-domain.com/{username}/{site-slug}
```

## What is included

- Email/password and Google sign-up and sign-in, account linking by verified
  email, expiring database-backed sessions, and sign-out
- Email verification and secure password-reset links
- A dashboard for creating and managing multiple independent portfolio sites
- Draft and published states
- An editor for introductions, about text, skills, projects, experience,
  contact details, and social links
- Profile image and PDF résumé uploads through Vercel Blob
- All 120 bundled themes, including their background patterns
- All 80 bundled font choices, loaded locally through `next/font`
- Public, responsive portfolio pages with their own metadata

## Stack

- Next.js App Router and React
- Neon Postgres through `@neondatabase/serverless`
- Vercel Blob
- Server actions and secure, HTTP-only session cookies

## Environment

Copy `.env.example` to `.env` and provide:

```env
DATABASE_URL=postgresql://...
BLOB_READ_WRITE_TOKEN=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
APP_URL=https://your-domain.com
RESEND_API_KEY=re_...
EMAIL_FROM=Portyfolio <hello@your-domain.com>
ADMIN_EMAIL=admin@your-domain.com
```

`DATABASE_URL_UNPOOLED` is preferred when available. `POSTGRES_URL` is also
accepted as a fallback.

Passwords are hashed with Node.js scrypt. Raw passwords are never stored.
Session tokens are stored as SHA-256 hashes.

Google OAuth uses authorization-code flow with state verification and PKCE.
Google-only accounts do not need or receive a password.

Verification and password recovery use expiring one-time database tokens.
Configure `RESEND_API_KEY` and a verified `EMAIL_FROM` sender for delivery.

## Google account setup

1. Create a Web application OAuth client in Google Cloud Console.
2. Add the exact authorized redirect URI:
   `https://your-domain.com/api/auth/google/callback`.
3. For local development, also add
   `http://localhost:3000/api/auth/google/callback`.
4. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `APP_URL` in `.env` and
   in the deployment environment.
5. Optionally set `GOOGLE_REDIRECT_URI` to override the callback derived from
   `APP_URL`.

If Google is not configured, the rest of the authentication system continues
to work and users see a clear setup message.

## Database

The app creates its schema lazily and the included initializer can create it
ahead of deployment:

```bash
pnpm db:init
```

The initializer is idempotent, so it is safe to run more than once.

## Local development

```bash
pnpm install
pnpm db:init
pnpm dev
```

Then open `http://localhost:3000`.

## Deploying

1. Deploy the repository to Vercel.
2. Add the database, Blob, and Google OAuth variables to the project
   environment.
3. Run `pnpm db:init` once with access to that Neon database.
4. Create an account, create a site, and publish it from the dashboard.

The `.env` file is ignored and must never be committed.
