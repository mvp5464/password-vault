import type { RequestHandler } from "express";
import { CreateEntrySchema, UpdateEntrySchema, LoginSchema } from "../config/zod";
import { verifyMaster } from "../utils/auth";
import { applyGate } from "../utils/passwordGate";
import { decrypt, deriveKey, encrypt } from "../utils/crypto";
import { db } from "../config/db";
import z from "zod";
import { loginRateLimit } from "../middleware/loginRateLimit";

const SALT = process.env.ENCRYPTION_SALT!;

type EntryInput =
  | z.infer<typeof CreateEntrySchema>
  | z.infer<typeof UpdateEntrySchema>;

/**
 * Map a validated entry to the columns we persist. Login uses the dedicated
 * `username`/`password` columns (unchanged); every other type stores all of
 * its sensitive fields as one encrypted JSON blob in `data`.
 */
function toColumns(entry: EntryInput, key: Buffer) {
  if (entry.type === "login") {
    return {
      username: entry.username,
      password: encrypt(entry.password, key),
      data: "",
    };
  }

  // Strip the envelope fields; everything else is the type payload.
  const { master, type, name, ...rest } = entry as EntryInput & {
    master: string;
    id?: number;
  };
  delete (rest as { id?: number }).id;

  return {
    username: "",
    password: "",
    data: encrypt(JSON.stringify(rest), key),
  };
}

/** Turn a DB row back into the uniform, type-aware object the client expects. */
function rowToEntry(row: any, key: Buffer) {
  const base = {
    id: row.id,
    type: row.type ?? "login",
    name: row.name,
    usageCount: row.usage_count,
  };

  if (base.type === "login") {
    return {
      ...base,
      username: row.username,
      password: row.password ? decrypt(row.password, key) : "",
    };
  }

  const fields = row.data ? JSON.parse(decrypt(row.data, key)) : {};
  return { ...base, ...fields };
}

/* -------- LOGIN -------- */
export const login: RequestHandler = async (req, res) => {
  if (!loginRateLimit()) {
    console.error("Too many login attempts");
    return res.status(429).json({
      error: "Too many login attempts",
    });
  }

  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { password } = parsed.data;

  // Time-based gate: strip the date prefix / hour suffix before the real check.
  const gate = applyGate(password);
  if (!gate.ok) {
    return res.json({ success: false });
  }

  return res.json({
    success: await verifyMaster(gate.base),
  });
};

/* -------- ADD -------- */
export const addEntry: RequestHandler = async (req, res) => {
  const parsed = CreateEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { master, type, name } = parsed.data;

  if (!(await verifyMaster(master))) {
    return res.status(401).send("Unauthorized");
  }

  const key = deriveKey(master, SALT);
  const { username, password, data } = toColumns(parsed.data, key);

  db.run(
    "INSERT INTO vault (type, name, username, password, data) VALUES (?, ?, ?, ?, ?)",
    [type, name, username, password, data],
  );

  return res.json({ success: true });
};

/* -------- LIST -------- */
export const listEntries: RequestHandler = async (req, res) => {
  const parsed = z.object({ master: z.string() }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { master } = parsed.data;

  if (!(await verifyMaster(master))) {
    return res.status(401).send("Unauthorized");
  }

  const key = deriveKey(master, SALT);

  const rows = db
    .query("SELECT * FROM vault")
    .all()
    .map((r: any) => rowToEntry(r, key));

  return res.json(rows);
};

/* -------- USE (increment copy/usage count) -------- */
export const useEntry: RequestHandler = async (req, res) => {
  const parsed = z
    .object({ master: z.string(), id: z.number() })
    .safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { master, id } = parsed.data;

  if (!(await verifyMaster(master))) {
    return res.status(401).send("Unauthorized");
  }

  db.run("UPDATE vault SET usage_count = usage_count + 1 WHERE id = ?", [id]);

  const row = db
    .query("SELECT usage_count FROM vault WHERE id = ?")
    .get(id) as { usage_count: number } | null;

  return res.json({ success: true, usageCount: row?.usage_count ?? null });
};

/* -------- DELETE -------- */
export const deleteEntry: RequestHandler = async (req, res) => {
  const parsed = z
    .object({ master: z.string(), id: z.number() })
    .safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { master, id } = parsed.data;

  if (!(await verifyMaster(master))) {
    return res.status(401).send("Unauthorized");
  }

  db.run("DELETE FROM vault WHERE id = ?", [id]);

  return res.json({ success: true });
};

/* -------- UPDATE -------- */
export const updateEntry: RequestHandler = async (req, res) => {
  const parsed = UpdateEntrySchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { master, id, type, name } = parsed.data;

  if (!(await verifyMaster(master))) {
    return res.status(401).send("Unauthorized");
  }

  const key = deriveKey(master, SALT);
  const { username, password, data } = toColumns(parsed.data, key);

  db.run(
    "UPDATE vault SET type = ?, name = ?, username = ?, password = ?, data = ? WHERE id = ?",
    [type, name, username, password, data, id],
  );

  return res.json({ success: true });
};
