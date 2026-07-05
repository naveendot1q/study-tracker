# Study Tracker

A minimal, installable (PWA) study-time tracker: a stopwatch you start when you sit
down to study, plus a dashboard for streaks, consistency, totals, and averages.
Dark mode by default. Built with Next.js (App Router) and Supabase, deployed on
Vercel.

## Features

- **Stopwatch** — start / pause / resume / finish, with an optional subject tag
  and note. Keeps running correctly even if you close the tab or lock your
  phone (it's timestamp-based, not a naive counter), and survives a reload.
- **Dashboard** — current streak, best streak, today's total, this week's
  total, 7-day daily average, 30-day consistency %, all-time total and
  average, a GitHub-style activity heatmap, a per-subject time breakdown, and
  a deletable session history.
- **Daily goal** — set minutes/day; it drives the progress bar under the
  stopwatch and the shading of the heatmap.
- **Dark / light mode** — dark by default, toggle in Settings, no flash on
  load, remembered per device.
- **PWA** — installable to your home screen, works offline for the shell and
  the stopwatch itself (only saving/syncing needs a connection).
- Keyboard shortcut: press **space** to start / pause / resume while on the
  Timer tab.

Each person's data is private — Supabase Row Level Security means a user can
only ever read or write their own rows.

## 1. Create your Supabase project

1. Go to [supabase.com](https://supabase.com) → New project. Save the
   database password somewhere safe.
2. Once it's ready, open **SQL Editor** → New query, paste the entire
   contents of [`supabase/schema.sql`](./supabase/schema.sql), and run it.
   This creates the `study_sessions` and `profiles` tables with Row Level
   Security already locked down to "you can only see your own rows".
3. Open **Settings → API Keys**. You'll need:
   - **Project URL**
   - **Publishable key** (`sb_publishable_...`) — on older projects this is
     instead called the **anon** key. Either works the same way here. Do
     **not** use the secret/service_role key anywhere in this app.
4. Open **Authentication → URL Configuration** and set:
   - **Site URL**: your Vercel URL once deployed (e.g.
     `https://your-app.vercel.app`). Use `http://localhost:3000` for now if
     you're only testing locally — you can change this later.
   - **Redirect URLs**: add both `http://localhost:3000/**` and your Vercel
     URL + `/**`.
5. Open **Authentication → Email Templates → Confirm signup** and replace
   the link in the template with:
   ```
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
   ```
   This is what makes the "confirm your email" link work with this codebase.
   (Alternative: Authentication → Providers → Email → turn **off** "Confirm
   email" if you'd rather skip email confirmation entirely for a personal
   project — either approach is fine.)

## 2. Run it locally

Requires Node 20.9+ (Node 22 LTS recommended).

```bash
npm install
cp .env.example .env.local
# edit .env.local and paste in your Project URL + publishable key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, and
start the timer.

## 3. Deploy to Vercel

1. Push this project to a GitHub repo.
2. Go to [vercel.com](https://vercel.com) → Add New → Project → import the
   repo.
3. Add the two environment variables from `.env.example` (with your real
   values) under **Settings → Environment Variables**.
4. Deploy. Then go back to Supabase's URL Configuration (step 1.4 above) and
   make sure your real Vercel URL is set as the Site URL / in Redirect URLs.

## 4. Install it as an app

- **iPhone/iPad (Safari)**: open the site → Share → Add to Home Screen.
- **Android (Chrome)**: open the site → menu (⋮) → Install app / Add to Home
  screen.
- **Desktop (Chrome/Edge)**: an install icon appears in the address bar.

## Project structure

```
app/                   Next.js App Router pages
  page.tsx              Timer (home)
  dashboard/page.tsx     Stats, heatmap, subject breakdown, history
  settings/page.tsx      Theme, daily goal, sign out
  login/page.tsx         Sign in / sign up
  auth/confirm/route.ts  Handles the sign-up confirmation email link
  manifest.ts            Generates the PWA manifest
components/            UI building blocks (stopwatch, heatmap, nav, ...)
lib/
  stats.ts               Streak/heatmap/aggregate math (framework-free)
  supabase/              Browser + server Supabase clients
proxy.ts               Refreshes the auth session and protects routes
supabase/schema.sql    Database schema + Row Level Security policies
public/sw.js           Service worker (offline shell caching)
```

## Notes & ideas for later

- **One device signed in, data everywhere**: sign in with the same account
  on your phone and laptop and your history stays in sync, since it all
  lives in Supabase.
- **Multiple concurrent timers**: the running stopwatch is tracked in that
  browser's local storage, so if you start it on your phone and also open
  the app on a laptop, they won't know about each other until you finish
  and it syncs to the dashboard. Fine for the intended one-timer-at-a-time
  use case.
- Things that would be reasonable to add later and were left out to keep
  this simple: Google/OAuth sign-in, a "forgot password" flow, a Pomodoro
  mode alongside the free-running stopwatch, and scheduled reminder
  notifications (possible, but needs a small backend cron job + web-push
  keys, more moving parts than this starter needed).
