const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "..", "ast_space.db");
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    date_joined TEXT NOT NULL,
    last_login_date TEXT,
    current_streak INTEGER DEFAULT 0,
    best_streak INTEGER DEFAULT 0,
    last_notified_miss_date TEXT
  );

  CREATE TABLE IF NOT EXISTS user_checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    checkin_date TEXT NOT NULL,
    UNIQUE(user_id, checkin_date),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

function formatToday() {
  return new Date().toISOString().slice(0, 10);
}

function getDayOffset(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = end - start;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

module.exports = {
  db,
  formatToday,
  getDayOffset
};