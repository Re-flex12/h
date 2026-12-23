# Study Planner

**Know exactly what to study today.** Add your exams, topics and free time, and get a short list of study sessions for each day.

React, TypeScript, Vite, Tailwind CSS and React Router. There is no backend, account or analytics: everything is saved in the browser's localStorage.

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

## Where things are

| Path | What it does |
|---|---|
| `src/domain/scheduler.ts` | Builds the schedule. Pure functions, no UI |
| `src/domain/plan.ts` | Pure changes to the plan: finishing a session, missed days, what doesn't fit, totals |
| `src/domain/timer.ts` | Timer maths, based on clock times rather than ticks |
| `src/domain/validate.ts` | Checks saved and imported data |
| `src/storage/storage.ts` | The only file that uses localStorage |
| `src/state/store.ts` | Connects storage and domain logic to React |
| `src/content/guides.tsx` | Text of the four guides |
| `src/pages/AboutPage.tsx` | **Placeholder text for you to replace** |
| `src/config.ts` | The site's name (also in `index.html`) |

To move to a database, write another `PlanStorage` in `storage.ts` and swap the `planStorage` export. Its methods are already asynchronous.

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
- The timer has no sound. When it ends, the page and the browser tab's title say so.
