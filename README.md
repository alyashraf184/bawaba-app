# Bawaba (بوابة)

[![CI](https://github.com/alyashraf184/bawaba-app/actions/workflows/ci.yml/badge.svg)](https://github.com/alyashraf184/bawaba-app/actions/workflows/ci.yml)

A web app that controls who gets through the gates of a residential compound. Residents create a visitor pass and
send it on WhatsApp, guards check it at the gate with a phone camera or a 6-digit code, and management sees every entry.
It works in Arabic and English, and is designed for phones first.

| 1. Resident shares a pass                                                                                                                                            | 2. Visitor opens it (Arabic)                                                                                                                                 | 3. Guard checks it                                                                                                                               | 4. A second use is refused                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/resident-share-pass.png" width="200" alt="Resident screen: a new pass with its QR code, 6-digit gate code and a Send on WhatsApp button"> | <img src="docs/screenshots/visitor-pass-arabic.png" width="200" alt="Visitor's pass page in Arabic, laid out right to left, with the QR code and gate code"> | <img src="docs/screenshots/guard-allowed.png" width="200" alt="Guard screen: a large green Allow entry answer with the visitor's name and unit"> | <img src="docs/screenshots/guard-denied.png" width="200" alt="Guard screen: a large red Do not allow entry answer, because the pass has already been used"> |

**Management's entry log**

<img src="docs/screenshots/admin-entry-log.png" width="800" alt="Admin entry log: each check with the visitor, unit, time, gate, guard, result and the reason for a refusal">

_All people and passes shown are made-up sample data._

> **Status:** feature-complete, not yet used by a real compound. It needs an independent security review before it is.

## What it does

- **Residents** create single-use or multi-use passes, share them, replace a link or cancel a pass.
- **Visitors** open a link. They need no account and no app.
- **Guards** start a shift at a gate, then scan a QR code or type the gate code for a clear green or red answer.
- **Admins** see today's numbers and the entry log, invite people, and manage units, gates and settings.

## How it works

```mermaid
flowchart LR
  R[Resident] -->|creates pass| A[Next.js app]
  A -->|QR link and code| R
  R -->|WhatsApp| V[Visitor]
  V -->|shows QR or code| G[Guard]
  G -->|checks pass| A
  M[Admin] -->|manages, reads log| A
  A <-->|every request limited by role| D[(Supabase Postgres)]
```

| Part                 | Tools                                                      |
| -------------------- | ---------------------------------------------------------- |
| Web app              | Next.js 16 (App Router), React 19, strict TypeScript       |
| Database and sign-in | Supabase: Postgres, Auth, Row Level Security               |
| Interface            | Tailwind CSS v4, shadcn/ui, next-intl (Arabic and English) |
| Tests                | Vitest, pgTAP, GitHub Actions                              |

## Interesting problems

### Two guards scan the same pass at the same moment

If both checks read "not used yet" before either one saves, two people get in on a single-use pass.
One database function makes the whole decision: it locks the pass, applies the rules, counts the use and writes the
log entry in a single transaction, so the second check has to wait and then sees that the pass is used.
A [test](tests/integration/concurrent-scan.test.ts) signs in as several guards and fires their checks at the same time.

### Keeping compounds and roles apart

Hiding a button does not protect data. Postgres [Row Level Security](supabase/migrations/20261217120200_security_rls.sql)
decides which rows each person can read, so a resident gets only their own unit's passes even if the app has a bug.
Foreign keys that include the compound also make it impossible to link one compound's data to another's.

### Pass links that cannot be guessed or read back

The QR code holds a long random token, and the database stores only its SHA-256 hash (a one-way fingerprint), so the
links cannot be rebuilt from it. The 6-digit code is a fallback for when scanning fails. It is short enough to guess, so
wrong attempts are limited for each guard.

### Not keeping visitor data forever

A [nightly job](supabase/migrations/20261220120000_visitor_retention.sql) removes visitors' names, phone numbers and notes
once the compound's retention period ends. The entry log keeps its history without the personal details.

### Arabic that reads correctly

The layout mirrors for right-to-left reading. The harder part is mixed text: inside an Arabic sentence, a browser can show
unit `52-101` as `101-52`. Names and numbers are isolated so they keep their own direction, and Arabic digits (`٥٢-١٠١`) are accepted.

## Tests

[CI](.github/workflows/ci.yml) runs these on every push, then makes a production build:

- **Unit tests** (Vitest) for dates, phone numbers, input rules and translations.
- **Database tests** (pgTAP) for permissions, pass rules and data retention.
- **Simultaneous-scan tests** against a real local database.

## Run it yourself

These steps are for Windows.

### 1. Install the tools

| Tool           | Version                                    | How                                                                                           |
| -------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Node.js        | 22 or newer (24 recommended, see `.nvmrc`) | https://nodejs.org or `winget install OpenJS.NodeJS.LTS`                                      |
| git            | any recent                                 | `winget install Git.Git`                                                                      |
| Docker Desktop | latest                                     | `wsl --install --no-distribution`, reboot, then `winget install -e --id Docker.DockerDesktop` |

Docker is needed only for the local Supabase database. It must be running before `npm run db:start`.
The Supabase CLI is installed with the project dependencies, so there's nothing global to install.

On macOS/Linux, install the same tools with your usual package manager.

### 2. Get the code and install dependencies

```bash
git clone https://github.com/alyashraf184/bawaba-app.git
cd bawaba-app
npm install
```

### 3. Start the local database

```bash
npm run db:start      # first run downloads Docker images; takes a few minutes
npx supabase status   # prints the local URL and keys
```

Supabase Studio (database UI) runs at http://127.0.0.1:54323.

### 4. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in the values from `npx supabase status`. `.env.local` is git-ignored. Never commit real keys.

`npm run db:start` also loads sample data (`supabase/seed.sql`): the Demo compound, 3 gates, 480 units (buildings 1-120, floors 1-4: `1-101` to `120-401`) and test accounts
(`admin@`, `resident1-3@`, `guard1-3@demo.test`, password `Bawaba-dev-2026`). These accounts exist only in your local database.

### 5. Run the app

```bash
npm run dev
```

Open http://localhost:3000. You land on the sign-in page; each test account goes to its own area
(`/admin`, `/resident` or `/guard`).

Emails (invitations, password resets) are not really sent locally. Read them in the local test inbox,
Mailpit, at http://127.0.0.1:54324. To try an invitation: sign in as `admin@demo.test`, open People,
Invite someone, then open the email in Mailpit.

Going live (Supabase cloud, Vercel, the first admin): follow [LAUNCH.md](LAUNCH.md) step by step.

## Scripts

| Script                                       | What it does                                     |
| -------------------------------------------- | ------------------------------------------------ |
| `npm run dev`                                | Start the dev server                             |
| `npm run build` / `npm start`                | Production build / serve it                      |
| `npm run check`                              | Lint, typecheck, formatting check and unit tests |
| `npm test`                                   | Unit tests (Vitest)                              |
| `npm run format`                             | Format all files with Prettier                   |
| `npm run db:start` / `db:stop` / `db:status` | Local Supabase stack                             |
| `npm run db:reset`                           | Rebuild the local DB from migrations + seed      |
| `npm run db:types`                           | Regenerate `src/types/database.ts`               |
| `npm run test:db`                            | Reset local DB, run DB + simultaneous-scan tests |

## Project layout

- `src/app`: the pages for each role, and the public pass page
- `src/lib`: shared logic for passes, sign-in, guards and admins
- `supabase/migrations`: the database tables, security rules and functions
- `supabase/tests`, `tests/integration`: database and simultaneous-scan tests

See [CLAUDE.md](CLAUDE.md) for the detailed architecture, conventions and security rules.

## Renaming the product

The name appears only in `src/config/app.ts` and under `app.name` in `src/messages/ar.json` and `src/messages/en.json`.
