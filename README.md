# AST_SPACE

AST_SPACE is a full-stack web app for students and aspirants preparing for high-paying product-based jobs through daily consistency.

## Features implemented

- User signup and login (secure password hashing + JWT authentication)
- Personalized dashboard after login
- Daily motivational quote (changes by day)
- Focus sections:
	- Aptitude: IndiaBix, PrepInsta
	- Coding: LeetCode, HackerRank, Codeforces, CodeChef
	- Communication: Toastmasters, TED, InterviewBuddy, Grammarly
	- Your Network & Jobs: LinkedIn, Naukri, Indeed, Apna, Wellfound, Glassdoor, Internshala, Unstop
- Daily streak tracking:
	- Starts from registration
	- Increments on daily check-in (on dashboard visit)
	- Resets when days are missed
- Missed-day reminder emails (SMTP configurable)

## Tech stack

- Backend: Node.js, Express
- Database: SQLite (`better-sqlite3`)
- Auth: JWT + bcrypt
- Scheduler: node-cron
- Mail: nodemailer
- Frontend: HTML, CSS, Vanilla JS

## Setup

1. Install dependencies

```bash
npm install
```

2. Configure environment

```bash
cp .env.example .env
```

Then update `.env` values.

3. Run project

```bash
npm run dev
```

or

```bash
npm start
```

Open: `http://localhost:4000`

## Notes

- SQLite DB file is created automatically as `ast_space.db`.
- If SMTP values are not set, app still runs; reminder emails are simply skipped.
