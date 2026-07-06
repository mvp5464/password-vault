import { Database } from "bun:sqlite";

export const db = new Database("vault.db");

db.run(`
  CREATE TABLE IF NOT EXISTS vault (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    username TEXT NOT NULL,
    password TEXT NOT NULL,
    usage_count INTEGER NOT NULL DEFAULT 0
  )
`);

// Migration: existing databases were created before usage_count existed.
// CREATE TABLE IF NOT EXISTS won't alter them, so add the column if missing.
const vaultColumns = db.query("PRAGMA table_info(vault)").all() as {
  name: string;
}[];
if (!vaultColumns.some((c) => c.name === "usage_count")) {
  db.run("ALTER TABLE vault ADD COLUMN usage_count INTEGER NOT NULL DEFAULT 0");
}

db.run(`
  CREATE TABLE IF NOT EXISTS master_password (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )
`);
