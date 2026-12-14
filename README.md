# FlowState — Smart Study Planner

**IAIB 2026 Screening Project · Problem Statement: StudySprint — Smart Study Planner**

As a student, it's honestly really easy to spend hours studying and still have no idea where your time actually went, which subject you accidentally ignored all week, or how close you are to your weekly goal. I built **FlowState** to fix that—it's a clean, browser-based study planner that turns daily study logs into clear charts, reminders, and focus sessions.

There is **no login, no sign-up, and no backend server**. Anyone can open the live link and start using it right away on a laptop or a phone. Everything saves automatically inside your browser (`localStorage`), so even if you refresh the page or close the tab, it **never resets your page**—your study history, weekly goal, exams, active tab, Today's Study Plan duration, and Light/Dark theme stay right where you left them.

If you want to see how the project came together step by step (including bugs I ran into and fixed), check out my [`DEVLOG.md`](./DEVLOG.md).

---

## Core Features (F1–F6 Checklist)

All six mandatory features from the problem statement are built in and working on both laptop and phone:

- **F1 — Add an entry**: Simple form to log a study session with **Date**, **Subject** (built-in list + option to type a custom subject), **Topic** (optional), **Minutes studied**, **Confidence (1 to 5)**, and **Notes** (optional). It checks your inputs and blocks bad entries like blank required fields, negative or zero minutes, more than 600 minutes in one go, impossible dates like `2026-02-30`, or future dates.
- **F2 — Saved history**: Lists every logged session **newest first**. Everything is stored locally in browser `localStorage`, so refreshing or reopening the browser keeps all your entries without needing an account. On desktop it shows as a clean table, and on phones it switches to stacked cards so you don't have to scroll sideways.
- **F3 — Edit and delete**: You can edit any past session or delete it (with an **Undo** button in case you misclicked). The moment you edit or delete something, the totals, chart, progress bar, streaks, and alerts update right away.
- **F4 — Filter or search**: Has a live search box (searches across subject, topic, and notes), a subject dropdown filter, custom From/To date pickers, and quick **7D / 30D / All** buttons to find old sessions fast.
- **F5 — Goal and dashboard**: Lets you set a weekly study-hours goal (and edit it right on the dashboard or in the Planner tab). The dashboard shows total hours studied in the **last 7 days** (today + the 6 days before it), a **Study Time per Subject** bar chart (switchable between Last 7 Days and All Time), your **weakest subject** based on lowest average confidence, and a live progress bar toward your weekly target.
- **F6 — Smart alerts**: Automatically shows helpful reminders that change as soon as your data changes—for example:
  - *"You haven't studied Science for 4 days. Time to revise it!"* (disappears or changes immediately once you log a new Science session)
  - *"You're 6 hours short of this week's target."* (recalculates live from your last 7 days total)
  - Plus week-over-week study comparisons and upcoming exam alerts.

---

## Extra Features I Added

Once the six core features were working properly, I added a few extra tools that actually make studying easier:

- **One-Click Dark & Light Mode**: Switch between Dark Mode and Light Mode anytime from the top workspace bar. Both modes have clean, high-contrast colors on desktop and mobile, and your choice stays saved locally even after refreshing.
- **Backup & Import Your Data (JSON)**: Export all your saved study sessions, weekly goals, exam dates, and SprintBot history into a `.json` backup file with one click, and **Import** it back whenever you want (great for moving your data between laptop and phone without needing an account).
- **Refresh-Safe Local Persistence (Desktop & Mobile)**: Every change—logged sessions, edits, weekly target, exams, Pomodoro progress, Light/Dark theme, active tab, chart view, and Today's Plan duration—is saved immediately to `localStorage` (plus flushed on `pagehide` / `beforeunload` for mobile browsers), so refreshing never resets your screen.
- **Smart "Today's Study Plan" Auto-Builder**: Pick how much free time you have today (`45m`, `60m`, `90m`, or `120m`) and FlowState builds a timed sprint + break schedule automatically—putting neglected subjects, low-confidence topics, and upcoming exams first. Clicking **Start Sprint** loads that exact subject, topic, and timer length straight into Focus Studio.
- **Confidence Growth Tracker (Before → After)**: Inside the Subject Health cards, you can see how your confidence has actually improved over time (like `3 → 4 (+1)`) along with a tiny trend line from your first session to your latest one.
- **Focus Studio (Pomodoro Timer)**: 25m Focus, 50m Deep Focus, 5m Short Break, and 15m Long Break modes with an animated progress ring, an optional calm ambient tone, a distraction-free fullscreen mode, and a **Complete & Log** button that saves the sprint straight into your study history.
- **Exam Countdown**: Add upcoming exams or tests to see how many days are left and how you should pace your revision.
- **28-Day Consistency Heatmap & Subject Health Map**: Shows your current streak, best streak, which days you studied over the last 4 weeks, and whether each subject is *Healthy*, *Needs attention*, or *Critical*.
- **Revision Radar**: Ranks topics from 0 to 100 based on low confidence, how many days ago you last studied them, and upcoming exam dates, with a one-click **Focus 25m** button.
- **SprintBot Study Coach (Offline, No API Key)**: A built-in study coach that reads your own dashboard numbers to answer questions like *"What should I study next?"* or *"Build me a 60-minute plan"* completely locally in the browser—no external API keys needed.
- **Study DNA, StudyQuest & Weekly Report**: Shows your peak study weekday and habits, balanced XP/levels (capped at 90 minutes per session so it doesn't encourage overworking), and a printable PDF / `.txt` weekly summary.

---

## Screenshots

> *(Add your desktop and mobile screenshots here before submitting—for example inside a `screenshots/` folder)*

- **Desktop Dashboard (Overview)** — Weekly hours, goal progress bar, smart alerts, subject bar chart, and 28-day heatmap
- **Log Session & Saved History** — Form validation, confidence picker, search/date filters, and edit/delete controls
- **Mobile View** — Compact bottom navigation bar and stacked session cards that fit neatly on a phone screen

---

## What I Worked On

I worked on the concept, planning, design direction, feature selection, and overall development process from start to finish. My contributions included:

- Deciding the direction and purpose of the application.
- Planning the features and functionality so every part of the problem statement is covered properly.
- Designing and refining the dashboard layout and user interface.
- Deciding how different sections should look and interact on both laptop and phone.
- Writing prompts and instructions to guide AI-assisted development.
- Reviewing generated code and integrating improvements.
- Testing features in the browser.
- Identifying unexpected behaviour and troubleshooting issues (like making sure data actually persisted after refresh and fixing mobile tab switching).
- Making decisions about additional features and improvements, plus keeping the GitHub repo clean.

---

## Browser Testing

Testing was performed directly in the browser during development (along with unit tests in `src/utils/analytics.test.ts`).

Features tested include:

- Adding study sessions (including checking that blank fields, negative numbers, and impossible or future dates get rejected).
- Editing and deleting entries (and checking that Undo and live dashboard updates work).
- Searching and filtering history (by keyword, subject, and date range).
- Saving and changing weekly goals.
- Updating dashboard statistics (last 7 days hours, subject chart, weakest subject, confidence growth trends, and smart alerts).
- Generating a Today's Study Plan and launching Sprint #1 directly into Focus Studio.
- Exporting a JSON backup file and importing it back to verify full restore.
- Switching between Light Mode and Dark Mode and refreshing the page on both desktop and mobile—confirming the page does **not** reset (study data, theme, active tab, chart view, and plan duration all stay intact).

---

## Project Structure

```text
├── index.html                        # Entry HTML file + Google Fonts
├── README.md                         # Project info & tool declarations
├── DEVLOG.md                         # Step-by-step development log
├── package.json                      # Dependencies & scripts
├── vite.config.ts                    # Vite + Tailwind CSS setup
├── tsconfig.json                     # TypeScript config
└── src/
    ├── main.tsx                      # React entry point
    ├── App.tsx                       # Main app state, localStorage sync & timer loop
    ├── index.css                     # Tailwind CSS v4 entry
    ├── styles/
    │   └── theme.css                 # Colors, fonts & print styles
    ├── types/
    │   └── study.ts                  # TypeScript types
    ├── utils/
    │   ├── dateUtils.ts              # Date math & strict calendar date checks
    │   ├── validation.ts             # Input validation for sessions & exams
    │   ├── analytics.ts              # 7-day stats, alerts, radar, Study DNA & SprintBot
    │   ├── storage.ts                # localStorage save/load, backup & demo data
    │   └── analytics.test.ts         # Automated unit tests
    └── components/
        ├── Header.tsx                # Top nav bar (desktop) + bottom nav bar (mobile)
        ├── OverviewTab.tsx           # KPIs, Today's Plan, Smart Alerts, heatmap & confidence growth
        ├── TodayPlanCard.tsx         # Smart 45m/60m/90m/120m sprint auto-builder
        ├── SubjectChart.tsx          # Study Time per Subject bar chart
        ├── SessionsTab.tsx           # Log/Edit form & searchable saved history
        ├── FocusStudioTab.tsx        # Pomodoro timer & fullscreen focus screen
        ├── PlannerTab.tsx            # Weekly goal split, Exam Countdown & Revision Radar
        ├── InsightsTab.tsx           # Study DNA, StudyQuest, SprintBot & weekly report
        └── ToastBar.tsx              # Notification bar with Undo
```

---

## How to Run It Locally (VS Code)

```bash
# 1. Install packages
npm install

# 2. Start the local dev server (opens at http://localhost:3000)
npm run dev

# 3. Run the unit tests
npm test

# 4. Type-check and build for production
npm run lint
npm run build
```

---

## AI Tools, Libraries & Tools Used

As required by the IAIB 2026 rules, here is every AI tool, app builder, library, and tool used to build this project:

### AI Tools & App Builders
- **Google NotebookLM** — Used at the start to break down the problem statement, brainstorm ideas, and put together the first single-file HTML prototype.
- **Google AI Studio Build** — Used with my prompts and direction to split the project into clean React + TypeScript components, improve the UI design and animations, add reliable `localStorage` saving, test everything, and clean up the repository.

### Libraries & Tech Stack
- **React 19** (`react`, `react-dom`) — Building the modular UI components
- **TypeScript** (`typescript`) — Keeping the code type-safe and easier to debug
- **Vite** (`vite`, `@vitejs/plugin-react`) — Fast local dev server and production build tool
- **Tailwind CSS v4** (`tailwindcss`, `@tailwindcss/vite`, `autoprefixer`) — Responsive styling
- **Motion** (`motion`) — Smooth animations and UI transitions
- **Lucide React** (`lucide-react`) — Icons across buttons and navigation
- **Node.js Test Runner & `tsx`** (`node:test`, `tsx`) — Running automated logic tests
- **Google Fonts** — `Outfit`, `Plus Jakarta Sans`, and `JetBrains Mono`

### Other Tools
- **VS Code** — Viewing and running the project locally
- **GitHub** — Public code repository
- **Vercel** — Free live hosting with no login required

---

## IAIB 2026 Guidelines & Privacy Checklist

- **Publicly accessible & zero login**: Opens straight into the working app with no sign-up or login screen.
- **No secrets, no API folders, no backend**: Zero API keys, zero `.env` files, and zero server folders anywhere in the repository.
- **100% browser-local storage**: All user data and preferences live locally in `localStorage` and can be backed up or restored via JSON.
- **Fictional sample data only**: The **Demo Data** button loads 100% fictional study sessions and mock exams—no real personal information is included.
- **Full transparency**: All AI tools, libraries, personal contributions, and development logs are clearly documented in this `README.md` and `DEVLOG.md`.

