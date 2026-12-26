# SpeakUp Coach: Project Plan

Status: planning only (nothing is built yet)
Date: 2026-12-22
Working name: **SpeakUp Coach** (can be renamed)

---

## 1. Goal

Help college students improve their spoken English **every day**, using the moments when they are already thinking about jobs.

> *An AI English coach that turns every job post a student sees into a speaking challenge, gives instant feedback, and offers a friendly Gossip Corner to practise without fear.*

### What the app does

1. **Smart voice prompts:** when a student comes across a word like *help*, *job description*, *hiring* or *interview*, the app speaks a short question.
2. **Spoken English answer:** the student answers aloud in English. The prompt stops only when the answer is real English and on topic.
3. **Instant feedback:** after each answer, the student sees a score, grammar corrections, a filler-word count and one tip.
4. **Gossip Corner:** a relaxed mode where students chat casually with AI personas or with other students, in English.
5. **Progress tracking:** streaks, levels, weekly reports and a dashboard for faculty.

### Who it is for

| User | Need |
|---|---|
| **Student** | Gets confident speaking English for interviews, group discussions and the workplace |
| **Faculty / placement cell** | Sees class progress and finds students who need support |
| **Admin** | Manages colleges, content and moderation |

---

## 2. Problem statement

- Many students understand English but are **not confident speaking** it.
- Classroom practice happens rarely, while interviews need **daily habit**.
- Students feel shy speaking in front of others, because they fear being judged.
- Current apps teach generic English that has nothing to do with the student's **real job search**.

**Our approach:** link practice to real job content and make it a daily habit through gentle prompts. Gossip Corner lowers the fear of speaking.

---

## 3. Scope decisions (what changed from the first idea, and why)

| Original idea | Problem | Final decision |
|---|---|---|
| Detect keywords in **any app** on the phone | iOS does not allow it. Android's Accessibility Service is restricted by Google Play for this use. Privacy risk. | Detect keywords **inside our app**, through a **Chrome extension** on job sites, through **Android job-alert notifications** (Notification Listener, with permission) and through **"Share to SpeakUp"** |
| **Always-on microphone** | Battery drain, privacy concerns, app-store rejection | **Push-to-talk** button, a home-screen widget and **scheduled daily challenges** |
| Voice alert that **only stops when answered** | Frustrating, impossible in class or on a bus, leads to uninstalls | **Gentle escalation** (voice, then notification, then reminder), **2 snoozes a day**, and a **Silent mode** (type now, speak later) |
| **Live voice rooms** with any student | Harassment and safety risk | **College-email login only**, AI moderation, report and block. Start with **text plus AI voice**; add peer voice rooms in phase 2 |
| Storing students' voice | India's **DPDP Act 2023** requires consent, and parental consent for under-18s | Clear opt-in, **no raw audio stored** (only transcripts and scores), a "Delete my data" button |

---

## 4. Features

### 4.1 Smart triggers (the unique feature)

A trigger is any event that starts a speaking challenge.

| Trigger source | How it works | Platform |
|---|---|---|
| **In-app keywords** | Keyword match on text in the job board, chat and Gossip Corner | Web + mobile |
| **Chrome extension** | Reads job posts on LinkedIn, Naukri and Indeed and spots words like "hiring" or "job description" | Desktop browser |
| **Job-alert notifications** | Android Notification Listener reads the text of job-alert notifications (LinkedIn, Naukri, Gmail) | Android |
| **Share to app** | The student shares a job post link or text to the app | Android + iOS |
| **Scheduled challenge** | Daily at times the student picks, for example 8 AM and 7 PM | All |
| **Faculty push** | A teacher sends a challenge to the whole class | All |

**Trigger content becomes the question.** Examples:

| Keyword or context | Voice prompt |
|---|---|
| Job post: *Java Developer* | "Tell me in 30 seconds why you are a good fit for this Java Developer role." |
| JD contains *stakeholder, scalable, agile* | "Use the word *stakeholder* in a sentence about a college project." |
| Student types *help* | "Explain your problem in English first, and then I will help you." |
| *Hiring* | "Imagine the HR person calls you now. Introduce yourself in 3 sentences." |
| *Interview* | "What is your biggest strength? Answer like you are in the interview." |

### 4.2 Voice answer and evaluation

1. The app speaks the prompt (text-to-speech).
2. The student taps **Hold to speak** and answers.
3. Speech-to-text turns the answer into text.
4. The AI checks:
   - **Is it English?** If not, it asks again politely.
   - **Is it relevant?** "Hello hello" does not count.
   - **Is it long enough?** The minimum length depends on the student's level.
5. If the answer passes, the prompt stops and feedback is shown.

### 4.3 Feedback after each answer

| Metric | Example |
|---|---|
| **Fluency score** (0–100) | 64 |
| **Grammar fix** | "I am having 2 years experience" → "I have 2 years of experience" |
| **Filler words** | "umm" × 4, "actually" × 3 |
| **Speaking speed** | 118 words per minute (target 120–150) |
| **Vocabulary used** | Used 2 of the 3 target words |
| **Pronunciation** (phase 2) | "Develop" was stressed on the wrong syllable |
| **One tip** | "Start with your strongest skill, not your name." |

Rule: **one main tip per answer**, so students aren't overwhelmed.

### 4.4 Gossip Corner

A casual, low-pressure mode where the conversation feels like chatting with friends.

**a) Chat with AI personas**

| Persona | Style | Practises |
|---|---|---|
| Canteen Friend | Casual, jokes, slang | Everyday conversation |
| College Senior | Helpful, shares placement stories | Career talk |
| Friendly HR | Warm, asks interview questions casually | Interview confidence |
| Strict Interviewer | Formal, asks follow-up questions | Pressure handling |
| Travel Buddy | Talks about places and food | Descriptive speaking |

**b) Chat with other students**
- **Topic of the day:** "Best movie this week?" or "Rate your hostel food."
- **Buddy matching:** students are paired with others at a similar level.
- **Anonymous mode:** nickname and avatar only, to reduce shyness.
- **GD rooms** (phase 2): 4–5 students plus an AI moderator who gives a topic, keeps time and scores each speaker.

**Safety rules**
- Login with a college email only
- AI moderation flags abusive messages before they are shown
- Report and block buttons
- Room rules shown before entry

### 4.5 Learning structure

- **Levels:** Beginner (A2), Intermediate (B1), Confident (B2), Interview-Ready (C1)
- **Placement test** on first login: 3 short spoken answers set the starting level
- **Scenario packs:** self-introduction, HR interview, technical interview, group discussion, phone call, email writing
- **Shadowing:** listen to a model sentence, repeat it, and compare
- **Mother-tongue hints:** the AI explains a mistake in Tamil, Hindi and other languages, while the practice stays in English

### 4.6 Motivation and gamification

- Daily **streak** counter
- **Badges:** "7-day streak", "Zero fillers", "First GD"
- Weekly **leaderboard** per college
- **Weekly report:** "Your fluency improved from 52 to 61 this week"
- **Certificate** when the student reaches Interview-Ready

### 4.7 Faculty / placement cell dashboard

- Class-wide average fluency and trends
- List of inactive students and those who need support
- Most common grammar mistakes in the class
- Push a challenge to a class
- Export a report as CSV or PDF

---

## 5. User flows

### 5.1 First-time student

```
Sign up (college email) → Consent screen (mic, data use) → Placement test (3 answers)
→ Level assigned → Choose daily challenge times → Home screen
```

### 5.2 Daily trigger flow

```
Trigger detected (keyword / schedule / job post)
        │
        ▼
App speaks prompt  ──► Student busy? ──► Snooze (max 2/day) or Silent mode (type)
        │
        ▼
Student holds mic and answers
        │
        ▼
Speech-to-text → AI evaluation (English? relevant? long enough?)
        │
   ┌────┴─────┐
 Fails      Passes
   │           │
"Try again,   Prompt stops → Feedback card → Streak +1 → Saved to progress
 a bit more"
```

### 5.3 Gossip Corner flow

```
Open Gossip Corner → Choose: AI persona  OR  Student room  OR  Topic of the day
→ Conversation (voice or text) → End → Summary: new words, mistakes, score
```

---

## 6. System architecture

```
┌──────────────────────────────────────────────────────────────┐
│                         CLIENTS                              │
│  Web app (React)   Mobile app (Flutter)   Chrome extension   │
│        │                  │                     │            │
│  Speech-to-text / text-to-speech on device (free) where possible│
└────────┼──────────────────┼─────────────────────┼────────────┘
         │                  │                     │
         ▼                  ▼                     ▼
┌──────────────────────────────────────────────────────────────┐
│                     BACKEND (API server)                     │
│  Auth │ Trigger service │ Evaluation service │ Chat service  │
│  Progress service │ Moderation service │ Dashboard service   │
└────────┬───────────────────┬────────────────────┬────────────┘
         │                   │                    │
         ▼                   ▼                    ▼
┌────────────────┐  ┌──────────────────┐  ┌─────────────────────┐
│ Database       │  │ LLM API          │  │ Real-time chat      │
│ (Supabase /    │  │ (feedback,       │  │ (Supabase Realtime; │
│  Firebase)     │  │  personas,       │  │  LiveKit for voice  │
│                │  │  moderation)     │  │  rooms in phase 2)  │
└────────────────┘  └──────────────────┘  └─────────────────────┘
```

### Main services

| Service | Responsibility |
|---|---|
| **Auth** | College-email login, roles (student, faculty, admin) |
| **Trigger service** | Gets trigger events, builds the right prompt from the content |
| **Evaluation service** | Checks the language, relevance and length, and builds the feedback |
| **Chat service** | AI persona chats and student rooms |
| **Moderation service** | Flags unsafe messages, handles reports |
| **Progress service** | Scores, streaks, levels, badges, weekly reports |
| **Dashboard service** | Faculty analytics and exports |

---

## 7. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Web frontend | **React + Next.js** | Popular, fast to build, free hosting on Vercel |
| Mobile app | **Flutter** | One codebase for Android and iOS |
| Browser extension | **Chrome Extension (Manifest V3)** | Reads job sites |
| Backend | **Node.js (Express)** or **Python (FastAPI)** | The team picks whichever it knows better |
| Database + auth + realtime | **Supabase** (or Firebase) | Free tier, built-in auth and live chat |
| Speech-to-text | **Web Speech API** / Android SpeechRecognizer (free), with a cloud speech-to-text service as an upgrade | Free to start |
| Text-to-speech | Built-in browser / phone voices | Free |
| AI (feedback, personas, moderation) | **LLM API** (a small, fast model) | Cheap per request |
| Pronunciation (phase 2) | Azure Speech pronunciation assessment (free tier) | Detailed pronunciation scores |
| Voice rooms (phase 2) | **LiveKit / Agora / 100ms** | Real-time group voice |
| Hosting | **Vercel** (web), **Render / Railway** (API) | Free tiers |

---

## 8. Data model (main tables)

| Table | Key fields |
|---|---|
| `users` | id, name, college_email, role, level, language_hint, consent_given, created_at |
| `colleges` | id, name, email_domain |
| `classes` | id, college_id, name, faculty_id |
| `triggers` | id, user_id, source (in_app / extension / notification / share / schedule / faculty), keyword, content_snippet, created_at |
| `challenges` | id, trigger_id, user_id, prompt_text, status (pending / snoozed / answered / skipped) |
| `answers` | id, challenge_id, transcript, duration_sec, created_at (**no audio stored**) |
| `feedback` | id, answer_id, fluency_score, grammar_fixes (JSON), filler_count, wpm, tip |
| `streaks` | user_id, current_streak, best_streak, last_active_date |
| `badges` | id, user_id, badge_type, earned_at |
| `chat_rooms` | id, type (ai_persona / student / gd), topic, persona |
| `messages` | id, room_id, sender_id, text, flagged, created_at |
| `reports` | id, message_id, reporter_id, reason, status |

---

## 9. Privacy, safety and compliance

1. **Consent first:** a clear opt-in screen explains the mic, notification access and data use. Under-18 students need parental consent (DPDP Act 2023).
2. **No raw audio stored:** only transcripts and scores are kept.
3. **On-device keyword matching:** for the notification listener and the extension, only the matched job text is sent, never the full browsing or notification history.
4. **Data deletion:** a "Delete my data" button removes everything about the student.
5. **Moderation:** messages are checked by AI, can be reported, and faculty or admins review them.
6. **Minimal permissions:** each permission is asked for only when the feature that needs it is first used.

---

## 10. Cost estimate (pilot: 100–300 students)

| Item | Monthly cost |
|---|---|
| Speech-to-text / text-to-speech (on-device) | ₹0 |
| LLM API (feedback + personas, short prompts) | ₹500 – ₹2,000 |
| Supabase / Firebase (free tier) | ₹0 |
| Hosting (Vercel / Render free tier) | ₹0 |
| Domain name (optional) | ~₹100 (₹800–1,200 a year) |
| Voice rooms (phase 2, free tier) | ₹0 at first |
| **Total** | **≈ ₹500 – ₹3,000 a month** |

These are estimates; check current provider pricing before launch.

**Ways to keep costs low**
- Use on-device speech features first.
- Keep LLM prompts short and cap answers at 60 seconds.
- Cache common prompts and persona openings.
- Set a daily AI usage limit per student.
- Add live voice rooms only after the pilot.

---

## 11. Timeline (team of 3–4 students, part-time)

| Phase | Weeks | Deliverables |
|---|---|---|
| **0. Setup and design** | 1–2 | Final features, wireframes, DB schema, repo setup, tech stack |
| **1. Core MVP** | 3–6 | Login, consent, placement test, in-app keyword triggers, voice prompt, speech-to-text, AI evaluation and feedback, streaks |
| **2. Gossip Corner** | 7–9 | AI personas, topic of the day, text chat between students, moderation, report/block |
| **3. Extension and triggers** | 10–11 | Chrome extension for job sites, Share-to-app, scheduled challenges |
| **4. Pilot and fixes** | 12–13 | Test with 50–100 real students, collect feedback, fix bugs |
| **MVP ready** | **≈ 3 months** | |
| **5. Phase 2 features** | +2–3 months | Android notification listener, voice rooms and GD rooms, pronunciation scoring, faculty dashboard, certificates, mother-tongue hints |

### Suggested team roles

| Role | Responsibility |
|---|---|
| Frontend developer | Web and mobile screens, voice recording UI |
| Backend developer | APIs, database, trigger and progress services |
| AI / integration developer | Prompts, evaluation logic, personas, moderation, speech |
| Designer / tester / PM | Wireframes, content (scenario packs, topics), testing, pilot coordination |

---

## 12. Feature priority (MoSCoW)

| Priority | Features |
|---|---|
| **Must have** | Login + consent, placement test, daily scheduled challenge, in-app keyword triggers, voice answer + AI feedback, streaks, AI personas in Gossip Corner |
| **Should have** | Chrome extension, Share-to-app, text chat between students with moderation, weekly progress report, snooze / Silent mode |
| **Could have** | Android notification listener, GD rooms, pronunciation scoring, mother-tongue hints, leaderboard, badges |
| **Won't have (for now)** | System-wide keyword monitoring, always-on microphone, storing raw audio |

---

## 13. Success metrics

| Metric | Pilot target |
|---|---|
| Daily active students | ≥ 40% of sign-ups |
| Average streak | ≥ 5 days |
| Challenges answered (not snoozed) | ≥ 70% |
| Fluency score improvement after 4 weeks | +10 points on average |
| Students who say they feel more confident (survey) | ≥ 70% |
| Uninstall rate in the first week | ≤ 15% |

---

## 14. Risks and mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| Students find prompts annoying | Uninstalls | Snooze, Silent mode, the student picks the times, gentle tone |
| Poor speech recognition for Indian accents | Wrong feedback | Test several speech-to-text options and accept small transcription errors in scoring |
| LLM costs grow | Budget overrun | Daily limits, short prompts, caching, a small model |
| Abuse in Gossip Corner | Safety and reputation | College-email login, AI moderation, reporting, faculty oversight |
| Play Store rejects a permission | Feature blocked | Notification listener is optional; core features need no special permissions |
| Students cheat with nonsense answers | Fake progress | Relevance and length checks by the AI |
| Low motivation after the first week | Drop-off | Streaks, badges, leaderboards, faculty challenges, weekly reports |

---

## 15. Future ideas

- **AI mock interview** with a full 15-minute session and a report
- **Resume-based questions:** upload a resume and get questions about your own projects
- **Video mode:** feedback on eye contact and posture through the camera
- **Offline mode** for low-network areas
- **Partnerships** with college placement cells and training institutes
- **More languages** for hints (Telugu, Kannada, Malayalam, Marathi, Bengali)

---

## 16. Next steps

1. Finalise the app name and the team roles.
2. Make wireframes for 6 key screens: Home, Voice prompt, Feedback card, Gossip Corner, Progress, Faculty dashboard.
3. Set up the repository, Supabase project and an LLM API key.
4. Build the **voice prompt → answer → feedback** loop first, since it is the heart of the app.
5. Run a small test with 10 friends before the larger pilot.
