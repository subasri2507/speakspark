# SpeakUp Coach: Specification

Status: draft, nothing is built yet
Date: 2026-12-30
Companion document: [plan.md](plan.md) (goals, cost, timeline, risks)

This document says **what** the system must do and how to tell that it does. Numbers such as limits and pass marks are proposed defaults, to be tuned during the pilot.

---

## 1. Scope

### 1.1 In the first release (MVP)

- College-email sign-up and consent
- Placement test
- Daily scheduled challenges and in-app keyword triggers
- Spoken answer, evaluation and feedback
- Gossip Corner with AI personas
- Streaks

### 1.2 Later releases

- Chrome extension, Share-to-app, student text chat, weekly report
- Android notification listener, group discussion rooms, voice rooms, pronunciation scoring, faculty dashboard, badges, leaderboard

### 1.3 Out of scope

- Monitoring keywords across all phone apps
- Always-on microphone
- Storing raw audio

---

## 2. Roles

| Role | Can do |
|---|---|
| `student` | Answer challenges, chat, see own progress, delete own data |
| `faculty` | See progress of own classes, push challenges, export reports, review reports of abuse |
| `admin` | Manage colleges, email domains, content and users |

Faculty see scores and activity. They **cannot** read a student's answer transcripts or AI persona chats.

---

## 3. Functional requirements

Priority: **M** = MVP, **S** = should have, **C** = could have.

### 3.1 Account and consent

| ID | Pri | Requirement | Accepted when |
|---|---|---|---|
| AUTH-1 | M | Sign up with a college email and a one-time code | An address outside a registered domain is rejected |
| AUTH-2 | M | Show a consent screen before any data is collected | No microphone or data feature works until the student accepts |
| AUTH-3 | M | Ask date of birth; under 18 needs verifiable parental consent | An under-18 account stays locked until a parent consents |
| AUTH-4 | M | "Delete my data" | All personal records are removed within 7 days |

### 3.2 Placement and levels

| ID | Pri | Requirement | Accepted when |
|---|---|---|---|
| LVL-1 | M | Three spoken questions on first login | A level from A2, B1, B2 or C1 is assigned |
| LVL-2 | S | Level moves up when the average score of the last 10 answers reaches 75 | The student is told about the new level |

### 3.3 Triggers and challenges

| ID | Pri | Requirement | Accepted when |
|---|---|---|---|
| TRG-1 | M | Keyword list: `help`, `job description`, `hiring`, `interview`; admin can edit it | Matching ignores case and matches whole words only (`helpful` does not match `help`) |
| TRG-2 | M | At most 1 keyword challenge per 30 minutes and 5 per day | Further matches create no challenge |
| TRG-3 | M | Student picks up to 2 daily challenge times and quiet hours | No voice prompt plays during quiet hours |
| TRG-4 | M | A challenge is spoken aloud and shown as text | The student can replay it |
| TRG-5 | M | Snooze for 15 minutes, at most 2 per day | The third snooze is not offered |
| TRG-6 | M | Silent mode: type the answer now, speak it within 24 hours | No sound plays; the streak counts only after the spoken answer |
| TRG-7 | M | Skip, at most 1 per day | The prompt stops and the challenge is marked `skipped` |
| TRG-8 | S | Chrome extension reads a job post when the student clicks its button | Only that post's text is sent |
| TRG-9 | S | Share a job post to the app | The challenge refers to the role or a term in the post |
| TRG-10 | C | Android notification listener for apps the student selects | Text from other apps is never sent or stored |

A voice prompt can always be closed. An unanswered challenge expires after 24 hours and resets nothing except that day's streak.

### 3.4 Answer and evaluation

| ID | Pri | Requirement | Accepted when |
|---|---|---|---|
| ANS-1 | M | Hold-to-speak recording, at most 60 seconds | Recording stops at 60 seconds |
| ANS-2 | M | Speech is turned into text and the student can re-record before sending | Only the transcript and duration reach the server |
| ANS-3 | M | An answer must be English, relevant and long enough | See the pass rules below |
| ANS-4 | M | A failed answer gets a reason and a retry | After 3 failed tries a sample answer is shown and the challenge is closed as `failed` |
| ANS-5 | M | Feedback appears after a pass | Shown within 5 seconds in 95% of cases |

**Pass rules**

| Level | Minimum words |
|---|---|
| A2 | 10 |
| B1 | 20 |
| B2 | 30 |
| C1 | 45 |

- **English:** at least 70% of the words are English. Names and technical terms do not count against the student.
- **Relevant:** the AI judges that the answer addresses the question.

### 3.5 Scoring

| Part | Weight | Basis |
|---|---|---|
| Grammar | 30% | Errors per 100 words |
| Relevance and content | 30% | AI rubric |
| Vocabulary | 20% | Range of words and use of target words |
| Fluency | 20% | Speaking speed (target 120–150 wpm) and filler words |

The total is 0–100. Filler words and speed are calculated by code, not by the AI. If the speech-to-text engine removes fillers, the filler count is hidden.

### 3.6 Gossip Corner

| ID | Pri | Requirement | Accepted when |
|---|---|---|---|
| GOS-1 | M | Chat by voice or text with 5 personas: Canteen Friend, College Senior, Friendly HR, Strict Interviewer, Travel Buddy | Each keeps its own tone and replies in English |
| GOS-2 | M | End-of-chat summary | Lists up to 3 mistakes and 3 new words |
| GOS-3 | M | The student is always told the persona is an AI | A label is visible in every persona chat |
| GOS-4 | S | Text rooms and topic of the day, with nicknames | Real names are hidden from other students |
| GOS-5 | S | Moderation before delivery, report and block | A flagged message is not delivered; a blocked user cannot message again |
| GOS-6 | C | Group discussion rooms of 4–5 students with an AI moderator | Each speaker gets a score |

### 3.7 Progress and dashboard

| ID | Pri | Requirement | Accepted when |
|---|---|---|---|
| PRG-1 | M | Daily streak | One passed spoken answer per calendar day (IST) keeps it |
| PRG-2 | S | Weekly report | Shows score change against the previous week |
| PRG-3 | C | Badges and college leaderboard | Leaderboard is opt-in |
| FAC-1 | C | Class dashboard | Shows average score, inactive students and common mistakes |
| FAC-2 | C | Push a challenge to a class and export CSV | Every student in the class receives it |

---

## 4. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Feedback within 5 s (95th percentile); screens load within 3 s on 4G |
| Capacity | 300 pilot students, 50 at the same time |
| Availability | 99% from 6 AM to 11 PM IST |
| Platforms | Android 9+, iOS 15+, current Chrome and Edge |
| Accessibility | Every voice prompt has a text version; readable font sizes |
| Security | HTTPS only; database access rules per role; API keys kept on the server |
| Cost | Daily AI limit of 30 requests per student |

---

## 5. Architecture and technology

- **Clients:** Flutter (mobile), React with Next.js (web), Chrome Extension Manifest V3
- **API:** FastAPI (Python)
- **Database, login, realtime:** Supabase (PostgreSQL with row-level security)
- **Speech:** phone or browser speech-to-text and text-to-speech
- **AI:** an LLM API for evaluation, personas and moderation, called only from the server

---

## 6. API (REST, JSON)

All routes need a signed-in user unless noted.

| Method and path | Purpose |
|---|---|
| `POST /auth/request-code` (public) | Send a one-time code |
| `POST /auth/verify` (public) | Verify the code and return a session |
| `POST /me/consent` | Record consent |
| `DELETE /me` | Delete the account and data |
| `POST /triggers` | Submit a keyword, job post or notification trigger |
| `GET /challenges?status=pending` | List challenges |
| `POST /challenges/{id}/snooze` | Snooze |
| `POST /challenges/{id}/skip` | Skip |
| `POST /challenges/{id}/answers` | Send a transcript and get the result |
| `GET /progress` | Scores, streak and level |
| `POST /chats` | Start a persona or room chat |
| `POST /chats/{id}/messages` | Send a message |
| `POST /messages/{id}/report` | Report a message |
| `GET /classes/{id}/dashboard` (faculty) | Class analytics |

**Example: submit an answer**

```json
POST /challenges/8f2c/answers
{ "transcript": "I have built two projects in Java ...", "duration_sec": 28, "mode": "voice" }
```

```json
{
  "passed": true,
  "score": 64,
  "grammar_fixes": [{ "said": "I am having", "better": "I have" }],
  "filler_count": 4,
  "wpm": 118,
  "tip": "Start with your strongest skill.",
  "streak": 5
}
```

A failed answer returns `"passed": false`, a `reason` (`not_english`, `off_topic` or `too_short`) and `tries_left`.

---

## 7. Data model

| Table | Fields |
|---|---|
| `colleges` | id, name, email_domain |
| `users` | id, college_id, name, email, nickname, role, birth_date, level, consent_at, parent_consent_at |
| `classes` | id, college_id, name, faculty_id |
| `class_members` | class_id, user_id |
| `triggers` | id, user_id, source, keyword, snippet (max 500 characters), created_at |
| `challenges` | id, user_id, trigger_id, prompt_text, status, snooze_count, expires_at |
| `answers` | id, challenge_id, transcript, duration_sec, mode, attempt, created_at |
| `feedback` | id, answer_id, score, grammar_fixes (JSON), filler_count, wpm, tip |
| `streaks` | user_id, current, best, last_active_date |
| `chats` | id, type, persona, topic, created_at |
| `messages` | id, chat_id, sender_id, text, flagged, created_at |
| `reports` | id, message_id, reporter_id, reason, status |

`status` is one of `pending`, `snoozed`, `passed`, `failed`, `skipped`, `expired`.

Transcripts, trigger snippets and persona chats are deleted after 90 days. Scores are kept until the account is deleted.

---

## 8. Screens

1. Sign-up and consent
2. Placement test
3. Home (streak, today's challenge, level)
4. Challenge (prompt, hold to speak, snooze, skip, Silent mode)
5. Feedback card
6. Gossip Corner and chat
7. Progress
8. Settings (times, quiet hours, permissions, delete data)
9. Faculty dashboard (later release)

---

## 9. Testing and release criteria

- Unit tests for keyword matching, limits, pass rules, scoring and streaks
- A set of at least 50 sample answers, marked by an English teacher, to check AI scoring; the AI should be within 10 points on 80% of them
- Speech-to-text tried with speakers of different Indian accents on low-cost phones
- Permission tests: a student cannot read another student's data
- MVP is ready when all **M** requirements pass and 10 test users complete a week without a blocking bug

---

## 10. Known limits and open questions

**Limits to check before building**

- **Speech privacy:** browser and phone speech recognition may send audio to Google or Apple for processing. "We do not store audio" is true; "audio never leaves the device" is not. The consent screen must say so.
- **Job-site terms:** LinkedIn's terms restrict extensions that read its pages, and other sites may too. Check each site's terms before building TRG-8. Share-to-app is the fallback.
- **iOS notifications:** speaking a prompt automatically while the app is closed is restricted. On iOS the challenge arrives as a notification and is spoken when opened.
- **Google Play:** notification access gets extra review.
- **Legal:** confirm consent and data rules under the DPDP Act with the college before the pilot.

**Open questions**

1. Final name: "SpeakUp Coach" or "SpeakSpark"?
2. Which colleges join the pilot, and who moderates reports?
3. Which LLM provider and what monthly budget?
4. Are any students under 18?
