# SpeakSpark

Daily spoken English practice for college students. Job posts and words like *hiring* or
*interview* become short speaking challenges, with feedback on each answer. Gossip Corner offers
relaxed chats with AI characters.

Status: first version (MVP), in development on the `dev` branch.
See [plan.md](plan.md) for the goals and [spec.md](spec.md) for the requirements.

## What works

- Sign-in with a college email and a one-time code, consent, and a lock for students under 18
- Placement test that sets a level
- Challenges at set times, from job posts, and from keywords in chats
- Spoken answers with a score, grammar fixes, speaking speed and one tip
- Snooze, skip, quiet hours, and Silent mode (type now, speak later)
- Gossip Corner with five AI characters and an end-of-chat summary
- Student rooms (18 and over): a topic of the day and a lounge, with a message filter, report and block
- Streaks, badges, automatic level-up, a 7-day summary and "Delete my data"
- Faculty: classes, a dashboard, CSV export, class challenges and review of reported messages
- A Chrome extension for practising with a job post you select
- Install on Android as an app and share job posts to it (needs the online version)

## Free services used

| Need | Service | Key needed |
|---|---|---|
| Speech to text, and reading aloud | The browser's Web Speech API | No |
| Feedback and AI characters | [Groq](https://console.groq.com/keys) free plan, trying three models in turn | Yes, free |
| Extra AI models (optional) | [Google Gemini](https://aistudio.google.com/apikey) free tier | Yes, free |
| Database | SQLite on your computer, [Supabase](https://supabase.com) free plan online | Only online |
| Login emails | Any SMTP account, such as Brevo or Gmail | Only online |

**Without any key the app still runs.** It uses simple built-in checks and says so on screen.

Free AI plans have daily limits per model for the whole app, not per student. Check yours at
[console.groq.com/settings/limits](https://console.groq.com/settings/limits). They suit a demo or a
small test group, not hundreds of daily students. When they run out, the basic checks take over.

Google may use text sent to the free Gemini tier to improve its products, and sets age rules for its
API. Read its terms before adding a Gemini key for students.

## Run it on your computer

You need [Python 3.12+](https://www.python.org/downloads/) and [Node.js 22+](https://nodejs.org).

**Windows: double-click `start.bat`.** It installs what is needed the first time, opens two windows
and then the app. Keep both windows open while you use it, and close them to stop.

Use **Chrome or Edge**, and allow the microphone when asked. Sign in with any email address: on your
own computer no email is sent, and the code is shown on the page.

### If something goes wrong

| Message | What to do |
|---|---|
| "SpeakSpark isn't running" | Double-click `start.bat` again |
| "The SpeakSpark API isn't running" | Read the error in the *SpeakSpark API* window |
| "The microphone is blocked" | Click the icon beside the address and allow the microphone |
| "This browser could not reach its speech service" | Use Chrome or Edge |

### Start it by hand

These commands are for Windows PowerShell.

**1. API** (first window)

```powershell
cd api
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env
.venv\Scripts\python -m uvicorn app.main:app --reload
```

To turn on AI feedback, paste your Groq key after `GROQ_API_KEY=` in `api/.env` and restart.
Never commit `.env`.

**2. Web app** (second window)

```powershell
cd web
npm install
npm run dev
```

Open http://localhost:3000 in Chrome or Edge.

## Chrome extension

1. Open `chrome://extensions`, turn on *Developer mode*, choose *Load unpacked* and pick the
   `extension` folder.
2. On any job site, select the text of a job post, right-click and choose
   *Practise this job in SpeakSpark*.

It uses only the text you select and never reads pages by itself, because sites such as LinkedIn
restrict extensions that do.

## Tests

```powershell
cd api
.venv\Scripts\python -m pytest
```

## Admin commands

Run these in the `api` folder with `.venv\Scripts\python -m app.admin`:

| Command | Use |
|---|---|
| `add-college "My College" mycollege.edu.in` | Let a college's students sign up |
| `parent-consent student@mycollege.edu.in` | Record a signed parent form and unlock the account |
| `make-faculty teacher@mycollege.edu.in` | Give a teacher the faculty screens (they sign in once first) |
| `add-keyword "campus drive"` / `remove-keyword help` | Change the trigger words |

## Put it online for free

1. **Database:** create a Supabase project and copy its *Session pooler* connection string. Turn off
   the project's *Data API*: this app does not use it, and leaving it on could expose the tables.
2. **API:** on Render, create a free web service from the `api` folder.
   Build: `pip install -r requirements.txt`.
   Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
   Set `ENV=production`, `DATABASE_URL`, `GROQ_API_KEY` and the `SMTP_` values from `.env.example`.
3. **Web app:** on Vercel, import the repo with `web` as the root folder and set `API_URL` to the
   Render address.
4. Run `add-college` for your college with the same `DATABASE_URL`.

Free Render services sleep when idle, so the first visit can be slow. If Render blocks SMTP ports on
its free plan, use an SMTP provider that offers port 2525.

## Limits to know about

- Prompts are spoken only while SpeakSpark is open in a browser tab.
- Speech to text works in Chrome, Edge and Safari. In other browsers, students can only type.
- The browser may send audio to its maker for speech to text. SpeakSpark never receives the audio.
- The basic check cannot judge whether an answer fits the question, and its scores are generous.
- The room filter catches clear abuse. Faculty should still check reported messages often.

## Not built yet

Android job-alert listener, store versions of the Android and iOS apps, group discussion rooms,
live voice rooms, pronunciation scores and a leaderboard.
