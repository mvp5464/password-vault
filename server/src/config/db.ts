import { Database } from "bun:sqlite";

export const db = new Database("vault.db");

db.run(`
  CREATE TABLE IF NOT EXISTS vault (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL DEFAULT 'login',
    name TEXT NOT NULL,
    username TEXT NOT NULL DEFAULT '',
    password TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL DEFAULT '',
    usage_count INTEGER NOT NULL DEFAULT 0
  )
`);

// Migrations: existing databases were created before some columns existed.
// CREATE TABLE IF NOT EXISTS won't alter them, so add any missing columns.
// Existing login rows get type='login' and empty data via the defaults.
const vaultColumns = db.query("PRAGMA table_info(vault)").all() as {
  name: string;
}[];
const hasColumn = (col: string) => vaultColumns.some((c) => c.name === col);

if (!hasColumn("usage_count")) {
  db.run("ALTER TABLE vault ADD COLUMN usage_count INTEGER NOT NULL DEFAULT 0");
}
if (!hasColumn("type")) {
  db.run("ALTER TABLE vault ADD COLUMN type TEXT NOT NULL DEFAULT 'login'");
}
if (!hasColumn("data")) {
  db.run("ALTER TABLE vault ADD COLUMN data TEXT NOT NULL DEFAULT ''");
}

db.run(`
  CREATE TABLE IF NOT EXISTS master_password (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )
`);
