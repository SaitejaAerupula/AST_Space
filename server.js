require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cron = require("node-cron");
const nodemailer = require("nodemailer");

const { db, formatToday, getDayOffset } = require("./src/db");

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "ast_space_dev_secret";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const quotes = [
  "Success is the sum of small efforts, repeated day in and day out.",
  "Discipline beats motivation when motivation fades.",
  "You do not rise to your goals, you fall to your systems.",
  "Consistency is what transforms average into excellence.",
  "One focused hour today is better than perfect plans tomorrow.",
  "Your future company is hiring your current habits.",
  "Keep coding, keep learning, keep showing up.",
  "Dream jobs are earned in ordinary daily practice.",
  "Progress is built by today, not someday.",
  "Every solved problem is a step toward your offer letter."
];

const resources = {
  aptitude: [
    { name: "IndiaBix", url: "https://www.indiabix.com/" },
    { name: "PrepInsta", url: "https://prepinsta.com/" }
  ],
  coding: [
    { name: "LeetCode", url: "https://leetcode.com/" },
    { name: "HackerRank", url: "https://www.hackerrank.com/" },
    { name: "Codeforces", url: "https://codeforces.com/" },
    { name: "CodeChef", url: "https://www.codechef.com/" }
  ],
  communication: [
    { name: "Toastmasters", url: "https://www.toastmasters.org/" },
    { name: "TED Talks", url: "https://www.ted.com/talks" },
    { name: "InterviewBuddy", url: "https://interviewbuddy.net/" },
    { name: "Grammarly", url: "https://www.grammarly.com/" }
  ],
  networkAndJobs: [
    { name: "LinkedIn", url: "https://www.linkedin.com/" },
    { name: "Naukri", url: "https://www.naukri.com/" },
    { name: "Indeed", url: "https://in.indeed.com/" },
    { name: "Apna", url: "https://apna.co/" },
    { name: "Wellfound", url: "https://wellfound.com/" },
    { name: "Glassdoor", url: "https://www.glassdoor.co.in/" },
    { name: "Internshala", url: "https://internshala.com/" },
    { name: "Unstop", url: "https://unstop.com/" }
  ]
};

function createToken(user) {
  return jwt.sign({ userId: user.id, name: user.name, email: user.email }, JWT_SECRET, {
    expiresIn: "7d"
  });
}

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = header.split(" ")[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token" });
  }
}

function getQuoteOfDay() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now - start;
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  return quotes[dayOfYear % quotes.length];
}

function calculateStreak(userId) {
  const today = formatToday();
  const row = db
    .prepare(
      `SELECT checkin_date FROM user_checkins
       WHERE user_id = ?
       ORDER BY checkin_date DESC
       LIMIT 1`
    )
    .get(userId);

  if (!row) {
    return { currentStreak: 1, isFirstCheckin: true, alreadyCheckedIn: false };
  }

  if (row.checkin_date === today) {
    const user = db.prepare("SELECT current_streak FROM users WHERE id = ?").get(userId);
    return {
      currentStreak: user.current_streak,
      isFirstCheckin: false,
      alreadyCheckedIn: true
    };
  }

  const dayGap = getDayOffset(row.checkin_date, today);

  if (dayGap === 1) {
    const user = db.prepare("SELECT current_streak FROM users WHERE id = ?").get(userId);
    return {
      currentStreak: user.current_streak + 1,
      isFirstCheckin: false,
      alreadyCheckedIn: false
    };
  }

  return { currentStreak: 1, isFirstCheckin: false, alreadyCheckedIn: false };
}

app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase());
  if (existingUser) {
    return res.status(409).json({ message: "User already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const today = formatToday();

  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, created_at, date_joined, current_streak, best_streak)
       VALUES (?, ?, ?, datetime('now'), ?, 0, 0)`
    )
    .run(name.trim(), email.toLowerCase(), passwordHash, today);

  const user = db.prepare("SELECT id, name, email FROM users WHERE id = ?").get(result.lastInsertRowid);
  const token = createToken(user);

  res.status(201).json({ token, user });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase());
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  db.prepare("UPDATE users SET last_login_date = ? WHERE id = ?").run(formatToday(), user.id);
  const token = createToken(user);

  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.get("/api/me", auth, (req, res) => {
  const user = db
    .prepare("SELECT id, name, email, date_joined, current_streak, best_streak FROM users WHERE id = ?")
    .get(req.user.userId);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json({ user });
});

app.get("/api/quote", auth, (req, res) => {
  res.json({ quote: getQuoteOfDay() });
});

app.get("/api/resources", auth, (req, res) => {
  res.json(resources);
});

app.post("/api/streak/checkin", auth, (req, res) => {
  const userId = req.user.userId;
  const today = formatToday();

  const streak = calculateStreak(userId);

  if (!streak.alreadyCheckedIn) {
    db.prepare("INSERT OR IGNORE INTO user_checkins (user_id, checkin_date) VALUES (?, ?)").run(userId, today);

    const user = db.prepare("SELECT best_streak FROM users WHERE id = ?").get(userId);
    const bestStreak = Math.max(user.best_streak, streak.currentStreak);

    db.prepare(
      "UPDATE users SET current_streak = ?, best_streak = ?, last_login_date = ? WHERE id = ?"
    ).run(streak.currentStreak, bestStreak, today, userId);
  }

  const updated = db
    .prepare("SELECT current_streak, best_streak, date_joined FROM users WHERE id = ?")
    .get(userId);

  const totalDays = getDayOffset(updated.date_joined, today) + 1;

  res.json({
    currentStreak: updated.current_streak,
    bestStreak: updated.best_streak,
    totalDays,
    alreadyCheckedIn: streak.alreadyCheckedIn
  });
});

app.get("/api/streak", auth, (req, res) => {
  const user = db
    .prepare("SELECT current_streak, best_streak, date_joined FROM users WHERE id = ?")
    .get(req.user.userId);
  const today = formatToday();
  const totalDays = getDayOffset(user.date_joined, today) + 1;

  res.json({
    currentStreak: user.current_streak,
    bestStreak: user.best_streak,
    totalDays
  });
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

function buildTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

async function sendMissedStreakReminders() {
  const transporter = buildTransporter();
  if (!transporter) {
    return;
  }

  const today = formatToday();
  const yesterdayDate = new Date(today);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  const users = db.prepare("SELECT * FROM users").all();

  for (const user of users) {
    const lastCheckin = db
      .prepare(
        `SELECT checkin_date FROM user_checkins
         WHERE user_id = ?
         ORDER BY checkin_date DESC
         LIMIT 1`
      )
      .get(user.id);

    const lastCheckinDate = lastCheckin ? lastCheckin.checkin_date : user.date_joined;
    const gap = getDayOffset(lastCheckinDate, today);

    if (gap >= 2 && user.last_notified_miss_date !== yesterday) {
      try {
        await transporter.sendMail({
          from: process.env.MAIL_FROM || process.env.SMTP_USER,
          to: user.email,
          subject: "AST_SPACE Streak Reminder",
          text: `Hi ${user.name}, you missed yesterday's learning check-in. Log in today to rebuild and stay consistent!`
        });

        db.prepare("UPDATE users SET last_notified_miss_date = ? WHERE id = ?").run(yesterday, user.id);
      } catch (error) {
        console.error(`Failed to send email to ${user.email}:`, error.message);
      }
    }
  }
}

cron.schedule("0 19 * * *", () => {
  sendMissedStreakReminders();
});

app.listen(PORT, () => {
  console.log(`AST_SPACE running on http://localhost:${PORT}`);
});