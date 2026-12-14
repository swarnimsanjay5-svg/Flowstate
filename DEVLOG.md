# FlowState — Development Log (DEVLOG)

This is my development log for **FlowState — Smart Study Planner** (built for the **IAIB 2026 Screening Project**). I kept track of how the project started, what choices I made along the way, what broke when I tested it in the browser, and how I fixed everything.

---

## Step 1 — Idea, Planning & First Prototype

When I read the *StudySprint — Smart Study Planner* problem statement, I wanted to build something I'd actually want to use during school exam prep—not just a plain form stuck above a table.

Here is what I planned out first:
- Make the main loop super clear: **Log what you studied → See your dashboard update right away → Get an alert telling you what needs attention → Jump straight into a focus timer**.
- Double-check all six mandatory features (**F1–F6**) before adding extras:
  - Logging Date, Subject, Minutes studied, and Confidence (1–5) with proper validation.
  - Showing saved history newest first, stored right in the browser with no login.
  - Editing and deleting entries with instant updates everywhere.
  - Searching and filtering by keyword, subject, and date range.
  - Weekly study-hours goal using the **last 7 days** (today + the 6 days before it).
  - Smart alerts that actually react to dates and data—like warning when Science hasn't been studied for 3+ days and clearing that warning as soon as you log a Science session.
- Pick bonus features that fit together naturally: a Pomodoro timer, Exam Countdown, 28-day consistency heatmap, Revision Radar, and an offline Study Coach (**SprintBot**) that works purely from your own data with zero API keys.
- I used **NotebookLM** early on to unpack the problem statement and build a first single-file HTML prototype to test out the layout and ideas.

---

## Step 2 — Fixing Local Persistence & Splitting Into Clean Files

When I reviewed the early single-file HTML prototype, I noticed two big problems:
1. Everything (HTML, CSS, and JavaScript) was crammed into one giant file, which would look messy on GitHub and be hard to maintain.
2. Saving relied on a notebook host API instead of regular browser `localStorage`, so refreshing the page in a normal browser wiped out the data.

Using **Google AI Studio Build** with my instructions and reviews, I refactored the project into proper modular files:
- `src/types/study.ts` for clean TypeScript types.
- `src/utils/` (`dateUtils.ts`, `validation.ts`, `analytics.ts`, `storage.ts`) to separate the math, date checks, alerts, and saving logic from the UI.
- `src/components/` (`Header`, `OverviewTab`, `SubjectChart`, `SessionsTab`, `FocusStudioTab`, `PlannerTab`, `InsightsTab`, `ToastBar`) + `src/styles/theme.css` so every section lives in its own clean file.
- Built real `localStorage` persistence (`flowstate_study_planner_v1`) that saves automatically on every single change, survives page refreshes, keeps Pomodoro progress intact, and lets you export or import a JSON backup.

---

## Step 3 — Upgrading the Look, Animations & Mobile Layout

Next, I focused on making the interface feel modern, smooth, and easy to use on both laptops and small phones:
- Redesigned the dashboard with a crisp dark theme, readable typography (`Outfit`, `Plus Jakarta Sans`, and `JetBrains Mono` for aligned numbers and timers), and electric lime highlights for primary actions and progress bars.
- Added smooth animations with `motion` (active tab underline, bar chart rise, progress bar transitions, Pomodoro SVG ring, and toast pop-ins).
- Built a proper mobile layout (`390px` screen width) with a compact 5-icon bottom navigation bar and stacked session cards instead of squished tables.

---

## Step 4 — Browser Testing & Bugs I Caught and Fixed

I tested every feature directly in the browser on both desktop and mobile screens, and also ran 7 automated unit tests (`src/utils/analytics.test.ts`).

### Things I Tested in the Browser
- **Adding study sessions**: Tested valid logs and made sure blank fields, negative/zero minutes, impossible dates like `2026-02-30`, and future dates are blocked with clear error messages.
- **Editing and deleting entries**: Edited a session, deleted it, clicked **Undo**, and checked that the dashboard numbers updated right away each time.
- **Searching and filtering history**: Tested keyword search, subject dropdown filtering, and `7D` / `30D` / `All` date presets.
- **Saving and changing weekly goals**: Changed the weekly target hours and verified that the progress bar and shortfall alert updated live.
- **Updating dashboard statistics**: Checked the last-7-days hours, subject chart toggle (`Last 7 Days` vs `All Time`), weakest subject card, and confirmed that logging a new Science session immediately cleared the Science inactivity alert.
- **Retaining data after refreshing the page**: Added and edited sessions, hit reload, and confirmed everything stayed saved from `localStorage`.

### Unexpected Issues Caught & Fixed
1. **Blank screen crash on first Vite run with `motion`**:
   - *What happened:* Opening the app threw an `Invalid hook call` / `useContext` error because Vite bundled two separate copies of React for `motion/react`.
   - *How it was fixed:* Added `resolve.dedupe: ['react', 'react-dom']` and `optimizeDeps.include` in `vite.config.ts` and cleared the Vite cache.
2. **Mobile tab switch stayed scrolled down and looked dimmed**:
   - *What happened:* Switching back to Overview on a phone screen kept the old scroll position from the previous tab, and staggered fade-in animations made the KPI cards briefly look dim.
   - *How it was fixed:* Made tab switches scroll straight back to the top, removed the exit delay between tabs, and made the KPI cards appear immediately at full brightness.
3. **Uneven card heights on desktop**:
   - *What happened:* The *Study Time per Subject* chart card and *28-Day Consistency* card didn't line up evenly at the bottom on wider screens.
   - *How it was fixed:* Stretched the chart container to full height so both panels align cleanly.

---

## Step 5 — Final Repo Cleanup for GitHub & Submission

Before pushing to GitHub, I cleaned up everything that didn't belong in the repo:
- Deleted the original uploaded HTML/PDF reference files, the empty `public/` folder, and `.env.example` so there are zero API keys, env files, or extra clutter.
- Removed unused packages (`@google/genai`, `express`, `dotenv`) from `package.json` so only libraries actually used by the app remain.
- Updated `.gitignore` to ignore hidden local tool folders.
- Re-ran `npm test`, `npm run lint`, and `npm run build` to make sure everything compiles cleanly with zero errors for Vercel deployment.

---

## Step 6 — Adding Stand-Out Final Polish & Refresh-Proof Persistence

After finishing the cleanup, I wanted FlowState to feel even more helpful for real daily studying, so I added these final upgrades:
1. **Smart "Today's Study Plan" Auto-Builder (`TodayPlanCard.tsx`)**: Pick `45m`, `60m`, `90m`, or `120m` right on the Overview tab and it generates a timed sprint + break plan that automatically puts neglected subjects, low-confidence topics, and upcoming exams first—with a 1-click **Start Sprint** button that loads that exact sprint into Focus Studio.
2. **Confidence Growth Tracker (Before → After)**: Upgraded the Subject Health cards to track each subject's confidence chronologically from your first session to your latest one (`3 → 4 (+1)` with a small trend sparkline), so you can actually see yourself getting stronger.
3. **One-Click Dark & Light Mode Switch**: Converted all colors to semantic CSS variables with proper contrast in both themes (deep forest-lime buttons in Light Mode and electric lime in Dark Mode), saved locally in `localStorage` so your preferred mode stays on after reloading.
4. **Backup & Import Data (JSON)**: Made sure users can download a `.json` backup of all their sessions, weekly goals, exams, and coach history and import it back anytime without needing an account.
5. **No Page Reset on Refresh (Desktop & Mobile)**: Saved not just the study data and theme, but also the active tab, chart view (`Last 7 Days` / `All Time`), and Today's Study Plan duration in `localStorage` (with `pagehide` / `beforeunload` flushing for mobile browsers) so refreshing never kicks you back to the starting screen.
- Added automated unit tests for all persistence and analytics features (11/11 passing) and tested everything in the browser on both desktop and mobile viewports.


