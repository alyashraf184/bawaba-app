# Going live: step by step

This guide takes the app from your computer to a real website the compound can use.
Do the steps in order, and tick each box as you go. Budget about two hours the first time.

You need:

- A **Supabase** account (the database and logins): https://supabase.com
- A **Vercel** account (the website): https://vercel.com, signed in with GitHub
- An **email sending service** with SMTP (for invitation and password emails), for example Resend, Brevo or Amazon SES
- A **domain name** (optional, e.g. `gate.example.com`). Without one, Vercel gives you `something.vercel.app`.
- This project working on your computer (see [README.md](README.md)), with all tests passing.

> **Money note.** Vercel's free Hobby plan is for non-commercial use only. If the compound pays for the
> app, use Vercel **Pro**. Supabase's free plan pauses a project after about a week with no activity
> and keeps **no backups**: for real residents, use Supabase **Pro** (daily backups).

---

## 1. Create the database (Supabase)

- [ ] In Supabase, click **New project**.
  - **Region: Central EU (Frankfurt)**. It is the closest to Egypt, and the website runs in Frankfurt too (`vercel.json`), so they talk quickly.
  - Choose a strong **database password** and save it in a password manager. You need it in the next step.
- [ ] Wait until the project says it is ready.
- [ ] Copy the project's **reference ID**: the part of the project URL after `/project/` (it looks like `abcdefghijklmnopqrst`).

## 2. Put the tables and security rules in it

On your computer, in the project folder:

```bash
npx supabase login
npx supabase link --project-ref YOUR_REFERENCE_ID
npx supabase db push
```

- `link` asks for the database password from step 1.
- `db push` runs every file in `supabase/migrations/` in order: the tables, the security rules (RLS) and the nightly cleanup job.
  It does **not** load `supabase/seed.sql`. That file is sample data with a public password, for your computer only.
- [ ] Check that the nightly visitor-data cleanup is scheduled. In the Supabase dashboard, open **SQL Editor** and run:

  ```sql
  select jobname, schedule from cron.job;
  ```

  You should see `anonymize-old-visitors` with `17 1 * * *` (every night at 01:17 UTC).

## 3. Set up logins and emails (Supabase dashboard → Authentication)

- [ ] **Sign-ups off.** In the sign-in/providers settings, turn **off** "Allow new users to sign up".
      Accounts must only be created by an admin's invitation.
- [ ] **Email + password on**, and **Confirm email** on.
- [ ] **URL configuration.**
  - **Site URL**: your website address, e.g. `https://gate.example.com` (no `/` at the end).
    The invitation and reset emails build their links from it.
  - **Redirect URLs**: add the same address followed by `/**`.
- [ ] **SMTP.** Connect your email service (host, port, user, password, sender address and name).
      Without it, Supabase's built-in email only reaches your own team members' addresses, and only a few per hour.
- [ ] **Email templates.** For **Invite user** and for **Reset password**:
  - Copy the subject from `supabase/config.jsonc` (search for `"subject"`).
  - Copy the whole body from `supabase/templates/invite.html` (or `recovery.html`).
  - The links must stay exactly as they are (`{{ .SiteURL }}/auth/confirm?token_hash=…`). The app depends on that form:
    a link opened by an email scanner does nothing until the person presses Continue.
- [ ] **Rate limits.** Every sign-in reaches Supabase from the website's server, so Supabase sees one address for everybody.
      Raise the limits for **sign-ups and sign-ins** and **token refreshes** (for example to 300 and 1800 per 5 minutes).
      The app has its own per-person and per-device limit on password guessing.
- [ ] **Password length**: set the minimum to 8, the same as the app.
- [ ] **JWT signing keys** (Project Settings → JWT Keys): the current key should be an **ECC (P-256)** key, as in new projects.
      If it says "Legacy HS256", create an ECC key and rotate to it. With ECC keys the website checks each login token
      itself, instead of asking Supabase over the network on every page.

## 4. Put the website online (Vercel)

- [ ] In Vercel: **Add New → Project**, and import this GitHub repository.
- [ ] Before the first deploy, add these **Environment Variables** (Settings → Environment Variables), for Production:

  | Name                                   | Value                                                             |
  | -------------------------------------- | ----------------------------------------------------------------- |
  | `NEXT_PUBLIC_APP_URL`                  | Your website address, e.g. `https://gate.example.com`             |
  | `NEXT_PUBLIC_SUPABASE_URL`             | Supabase → Project Settings → API: the project URL                |
  | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → API Keys: the **publishable** key (`sb_publishable_…`) |
  | `SUPABASE_SECRET_KEY`                  | Supabase → API Keys: a **secret** key (`sb_secret_…`)             |

  > **The secret key can read and change everything.** Put it only in Vercel's settings. Never in the code,
  > a chat, a screenshot, or a variable whose name starts with `NEXT_PUBLIC_`. If it ever leaks, create a new
  > secret key in Supabase, put it in Vercel, redeploy, then delete the old one.

- [ ] Deploy. The region is set to Frankfurt by `vercel.json`.
- [ ] If you have a domain: Settings → Domains → add it, and follow Vercel's DNS instructions.
      Then make sure `NEXT_PUBLIC_APP_URL` (Vercel) and **Site URL** (Supabase) are both exactly that address, and redeploy.

## 5. Create the compound and the first admin

- [ ] Supabase → **Authentication → Users → Invite user**: enter the first admin's email. **Don't open the email yet.**
- [ ] Open `supabase/setup/first-compound.sql`, and change the four values at the top:
      compound name, gate names, the admin's email (the one you just invited) and their full name.
- [ ] Supabase → **SQL Editor**: paste the whole file and press **Run**. It should say `Done: compound "…" with 3 gates`.
      If something is wrong it says what, and changes nothing.
- [ ] Now open the invitation email, press **Continue**, choose a password. You land on the admin screen.

## 6. Fill in the compound (in the app, as the admin)

- [ ] **Settings**: check the compound name, the longest visitor pass, and how long visitor details are kept
      (Egypt's data protection law: keep personal data only as long as needed; 90 days is a sensible start).
- [ ] **Units → Add buildings**: from building 1 to 120, 4 floors each, adds `1-101` … `120-401`.
      (At most 500 units at a time; do two rounds for more.)
- [ ] **Gates**: check the names.
- [ ] **People → Invite someone**: invite the guards first, then a few test residents.

## 7. Test it for real, before telling residents

Use two phones: one as a resident, one as a guard.

- [ ] Resident: create a pass, send it on WhatsApp to the other phone.
- [ ] The link opens the pass page with a QR code and a 6-digit code.
- [ ] Guard: start a shift at a gate, scan the QR → green **Allow entry**. Scan again → red **already used**.
- [ ] Guard: type the code of another pass → it works too.
- [ ] Resident: cancel a pass → the guard gets **Do not allow entry**.
- [ ] Admin: the entry log shows each check.
- [ ] "Forgot your password?" sends an email whose link works.
- [ ] On each phone, use **Add to Home Screen**: the app opens full screen with its gate icon.

## 8. Every day after launch

- **Updating the app**: push to GitHub, and Vercel deploys by itself.
  If the update has a new file in `supabase/migrations/`, run `npx supabase db push` **first**, then deploy.
- **Backups**: on Supabase Pro, daily backups are automatic (Database → Backups). On the free plan there are none.
- **Is the nightly cleanup running?** In the SQL Editor:
  `select status, start_time from cron.job_run_details order by start_time desc limit 5;`
- **Someone moved out**: People → their name → **Disable account**. Their passes stop working at once.
- **A guard lost their phone**: disable their account at once; the lost phone can no longer check passes.
  Turning the account back on would let that phone in again, so leave it disabled and invite them again with a different email.
- **Errors**: Vercel → your project → **Logs**. Messages like `invite failed` or `validate_pass failed` say what went wrong.
