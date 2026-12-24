# Study Effect

**Know exactly what to study today.** Add your exams, topics and free time, and get a short list of study sessions for each day.

React, TypeScript, Vite, Tailwind CSS and React Router. It works without an account, saving to the browser's localStorage. People who create an account (Supabase) get the same plan on every device. There are no analytics.

This is a self-contained project. It shares nothing with the PHYSENG site in the parent folder.

## Run

Needs Node 22 or newer. Run everything from this folder (`study-planner/`).

```bash
npm install
```

```bash
npm run dev
```

## Test and build

```bash
npm test
```

```bash
npm run build
```

The build type-checks first, then writes a static site to `dist/`. `npm run preview` serves it locally.

## Deploy

In either service, import the repository and set the **root directory** (Vercel) or **base directory** (Netlify) to `study-planner`. The build command and output folder are picked up automatically. `vercel.json` and `netlify.toml` send every path to `index.html`, so links such as `/today` work when opened directly.

## Accounts (Supabase)

Accounts use the Supabase project **study-planner** (`mskytqphafhuvbvflcme`, Frankfurt), separate from PHYSENG. The database is already set up; `supabase/schema.sql` is the record of it. The URL and publishable key are in `src/config.ts` and are safe to be public.

These settings can only be changed in the [Supabase dashboard](https://supabase.com/dashboard/project/mskytqphafhuvbvflcme):

1. **Authentication → URL Configuration:** set **Site URL** to your live address, and add `https://your-address/**` to **Redirect URLs**. Email links go to the wrong place without this.
2. **Authentication → Sign In / Providers → Email:** Supabase's built-in email service only delivers to members of your Supabase team. Until you set up your own under **Authentication → Emails → SMTP Settings**, turn **Confirm email** off, or nobody else can finish signing up. Password reset emails also need SMTP.
3. In the same place, set the minimum password length to 8, to match the sign-up form.

Free Supabase projects pause after a period without use. While paused, logging in and syncing stop, but the planner still works in the browser.

How sync works: this browser's copy is always used first, and changes are sent about two seconds later. If two devices change the plan separately, the newer edit wins and study history from both is kept. Logging out removes the plan from that browser.

The Terms and Privacy Policy (`src/pages/LegalPages.tsx`) are a plain-language starting point, not legal advice. Contact details are in `src/config.ts`. After a change that matters, update `TERMS_VERSION` there and account holders will be asked to accept again.

## Where things are

| Path | What it does |
|---|---|
| `src/domain/scheduler.ts` | Builds the schedule. Pure functions, no UI |
| `src/domain/plan.ts` | Pure changes to the plan: finishing a session, missed days, what doesn't fit, totals |
| `src/domain/timer.ts` | Timer maths, based on clock times rather than ticks |
| `src/domain/validate.ts` | Checks saved and imported data |
| `src/storage/storage.ts` | The only file that uses localStorage |
| `src/storage/remote.ts` | The only file that talks to Supabase |
| `src/state/account.ts` | Logging in and out, and syncing |
| `src/domain/clock.ts` | Countdown, stopwatch and pomodoro maths |
| `src/state/store.ts` | Connects storage and domain logic to React |
| `src/content/guides.tsx` | Text of the four guides |
| `src/content/quotes.ts` | The daily quotes |
| `src/config.ts` | The site's name (also in `index.html`) |

## How scheduling works

1. A topic needs 3, 2 or 1 sessions (weak, okay, strong), minus those finished with "Got it". So "Need more practice" adds one, and "Didn't finish" keeps the session in the plan.
2. Days aim for up to 3 sessions, and use more of your available time only if the work wouldn't fit otherwise.
3. If there isn't room before an exam, later repeats are left out first, then stronger topics. The app always says what was left out.
4. Each slot goes to the best topic: subjects not yet used that day, then nearer exams and weaker topics. Repeats are at least two days apart when there's time.

## Assumptions

- The project lives in its own folder because the repository already contains another site.
- An exam today counts as closed, because sessions must come before the exam day.
- Changing subjects, topics or study time rebuilds the whole schedule, including today. Finishing a session leaves the rest of today alone.
- "Didn't finish" and "Need more practice" sessions go to a later day, and to today only if nothing else is free before the exam.
- "Topics covered" means studied at least once ("Got it" or "Need more practice").
- "Time studied" uses the timer, or the session length without it. You can correct it before answering. It includes "Didn't finish" time and deleted topics.
- Starting study time is 60 minutes on weekdays and 75 at weekends. Session length can be changed in the planner.
- Breaks between sessions aren't counted in the available minutes.
- Changing the timer affects that sitting only, not the plan.
- Exams more than two years away are planned as if they were two years away.
- Needs a browser from mid-2024 or later (Safari 17.5, Chrome 123, Firefox 120 or newer).
- An exam added on the dashboard is a subject in the planner, so it only needs topics to get study sessions.
- New visitors see the introduction at `/`. Anyone with a plan or an account goes to the dashboard.
- Homework due dates are reminders only. They don't add study sessions or use up study time.
- The daily quotes were written for this site, so they aren't attributed to anyone. There are 60, changing at the student's midnight.
- Pausing the stopwatch or countdown starts a rest timer. Pomodoro doesn't do this, because it has its own rest periods.
- The Timer page isn't added to study time, because it isn't linked to a topic. It stays on the device and isn't synced.
- The time zone follows the device unless changed in Settings. The choice is kept per device and isn't synced.
- The folder, Supabase project and browser storage keys still use the working name `study-planner`. Renaming the storage keys would make people lose saved plans.
- The Timer page can play a sound. The session timer on Today only shows a message and changes the tab's title.
