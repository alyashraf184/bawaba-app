# Bawaba

Gate access for residential compounds. Residents create visitor passes and share them on WhatsApp,
guards scan them at the gate, and management sees every entry. Arabic and English, mobile-first.

> Status: **M5 – admin screens**. Residents create and share passes; guards start a shift at a gate and check passes by camera or 6-digit code; admins see today's numbers and the entry log, invite people and manage units and gates.

## Setup on a fresh machine (Windows)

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
git clone <repo-url> bawaba
cd bawaba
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

Before going live:

- Connect a real email provider (Supabase: Authentication, Emails, SMTP settings).
  Supabase's built-in sender allows only a few emails per hour and is meant for testing.
- Raise Supabase's per-IP sign-in and token-refresh limits (Supabase: Authentication, Rate Limits).
  Every request reaches Supabase from our server, so those limits are shared by ALL users. The app
  limits guessing itself, per email and per visitor (see "Sign-in throttle" in CLAUDE.md).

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

See [CLAUDE.md](CLAUDE.md) for architecture, conventions and security rules.

## Renaming the product

The name appears only in `src/config/app.ts` and under `app.name` in `src/messages/ar.json` and `src/messages/en.json`.
