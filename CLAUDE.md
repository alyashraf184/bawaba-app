# Bawaba: compound gate access system

@AGENTS.md

Residents create visitor passes (QR + 6-digit code) and share them on WhatsApp. Guards scan them at the gate.
Admins manage units, people, gates and logs. The sample data is a demo compound with 3 gates.
The product name is a working title. It lives only in `src/config/app.ts` and `app.name` in `src/messages/*.json`.

## Commands

| Task                          | Command                                                                       |
| ----------------------------- | ----------------------------------------------------------------------------- |
| Dev server                    | `npm run dev` (http://localhost:3000)                                         |
| Everything CI would check     | `npm run check` (lint, typecheck, prettier, vitest)                           |
| Unit tests                    | `npm test` / `npm run test:watch`                                             |
| Format                        | `npm run format`                                                              |
| Local Supabase (needs Docker) | `npm run db:start` / `db:stop` / `db:status`                                  |
| Any Supabase CLI command      | `npx supabase <cmd>`. The CLI is a pinned devDependency, not a global install |

## Stack

Next.js 16 App Router (TypeScript strict, `noUncheckedIndexedAccess`), Supabase (Postgres, Auth, RLS),
Tailwind v4 + shadcn/ui (Radix base, `rtl: true`), next-intl, Zod, Vitest. Deploy target: Vercel + Supabase cloud.

- Next.js 16 renamed `middleware.ts` to `proxy.ts`. Check `node_modules/next/dist/docs/` before using any Next API.
- `cacheComponents` is deliberately **off** (see `next.config.ts`).

## Architecture

```
src/
  app/              routes (planned: /resident, /guard, /admin, /p/[token] public pass page)
  components/ui/    shadcn components (generated, edit sparingly)
  components/       app components
  config/app.ts     app name, time zone
  i18n/             locale config, request config, locale server action
  messages/         ar.json, en.json (en.json is the typed reference shape)
  lib/              shared server/client utilities
supabase/
  config.jsonc      local stack config
  migrations/       ALL schema changes, as SQL (never edit the DB by hand)
  tests/            pgTAP database tests
```

### i18n / RTL

- No locale prefix in URLs. The locale comes from the `NEXT_LOCALE` cookie, then Accept-Language, then `ar` (default). See `src/i18n/config.ts`.
- `<html lang dir>` and shadcn's `DirectionProvider` are set from the locale in the root layout.
- **Use logical Tailwind classes only**: `ms-/me-/ps-/pe-/start-/end-/text-start`, never `ml-/mr-/pl-/pr-/left-/right-/text-left`.
- Every user-facing string goes in BOTH message files. A test fails if their keys differ.
- Font: IBM Plex Sans Arabic (covers Arabic and Latin).

### Security rules (non-negotiable)

- QR codes hold only a random token (≥128-bit, base64url). The DB stores only its SHA-256 hash.
- Pass validation happens only in one Postgres RPC (row lock, atomic use-count and access-event write).
- RLS is enabled on every table and isolated by `compound_id`. Residents see their unit, guards see what scanning needs, admins see their compound.
- The secret key (`SUPABASE_SECRET_KEY`) is server-only. Never use it with `NEXT_PUBLIC_` or in client components.
- Every admin action and pass revoke writes to `audit_log`.
- Collect minimal personal data (Egypt Law 151/2020). Visitor data is anonymized after the retention period.

## Conventions

- Small, focused files. Server logic lives in server actions and route handlers, never in client components.
- Validate every input with Zod at the server boundary.
- DB types are generated from the schema (`supabase gen types`). Don't hand-write them.
- Conventional commits, one per meaningful step. No `Co-Authored-By` or "Generated with" lines.
- No dead code. Stubs are marked `TODO(phase2)`.
