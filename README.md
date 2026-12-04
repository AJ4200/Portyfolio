# Portyfolio

Portyfolio is a multi-site portfolio builder. A user owns one account and can
create as many portfolio sites as needed, each with its own public address,
content, theme, font, profile image, and résumé.

Published sites use:

```text
https://your-domain.com/{username}/{site-slug}
```

## What is included

- Email and password sign-up, sign-in, expiring database-backed sessions, and
  sign-out
- A dashboard for creating and managing multiple independent portfolio sites
- Draft and published states
- An editor for introductions, about text, skills, projects, experience,
  contact details, and social links
- Profile image and PDF résumé uploads through Vercel Blob
- All 120 CommonFunLib themes, including their original background patterns
- All 80 CommonFunLib font choices, loaded locally through `next/font`
- Public, responsive portfolio pages with their own metadata

The theme and font catalog is sourced from
[`AJ4200/CommonFunLib`](https://github.com/AJ4200/CommonFunLib/tree/master/cfl-web/src/lib).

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
```

`DATABASE_URL_UNPOOLED` is preferred when available. `POSTGRES_URL` is also
accepted as a fallback.

Passwords are hashed with Node.js scrypt. Raw passwords are never stored.
Session tokens are stored as SHA-256 hashes.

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
2. Add `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` to the project environment.
3. Run `pnpm db:init` once with access to that Neon database.
4. Create an account, create a site, and publish it from the dashboard.

The `.env` file is ignored and must never be committed.
