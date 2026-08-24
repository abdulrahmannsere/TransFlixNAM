import Database from "better-sqlite3";import bcrypt from "bcryptjs";import fs from "node:fs";import path from "node:path";
const dir=path.resolve("data");fs.mkdirSync(dir,{recursive:true});const db=new Database(path.join(dir,"transflixnam.db"));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,username TEXT NOT NULL UNIQUE,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'user',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS movies(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,description TEXT,category TEXT NOT NULL,genre TEXT,poster TEXT,video_url TEXT,release_year INTEGER,duration INTEGER,rating REAL DEFAULT 0,featured INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS watchlist(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,movie_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,movie_id));
CREATE TABLE IF NOT EXISTS favorites(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,movie_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,movie_id));
CREATE TABLE IF NOT EXISTS watch_history(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,movie_id INTEGER NOT NULL,progress INTEGER DEFAULT 0,updated_at TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,movie_id));
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user_id INTEGER NOT NULL,expires_at INTEGER NOT NULL);
`);
const admin=db.prepare("SELECT id FROM users WHERE username=?").get("admin");if(!admin){const hash=bcrypt.hashSync("admin123",12);db.prepare("INSERT INTO users(username,email,password,role) VALUES(?,?,?,'admin')").run("admin","admin@transflixnam.local",hash);console.log("Created admin: admin / admin123 — change it immediately.");}
db.close();