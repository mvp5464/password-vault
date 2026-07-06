import type { RequestHandler } from "express";
import { CreateEntrySchema, LoginSchema } from "../config/zod";
import { verifyMaster } from "../utils/auth";
import { decrypt, deriveKey, encrypt } from "../utils/crypto";
import { db } from "../config/db";
import z from "zod";
import { loginRateLimit } from "../middleware/loginRateLimit";

const SALT = process.env.ENCRYPTION_SALT!;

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

  return res.json({
    success: await verifyMaster(password),
  });
};

/* -------- ADD -------- */
export const addEntry: RequestHandler = async (req, res) => {
  const parsed = CreateEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { master, name, username, password } = parsed.data;

  if (!(await verifyMaster(master))) {
    return res.status(401).send("Unauthorized");
  }

  const key = deriveKey(master, SALT);
  const enc = encrypt(password, key);

  db.run("INSERT INTO vault (name, username, password) VALUES (?, ?, ?)", [
    name,
    username,
    enc,
  ]);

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
    .map((r: any) => ({
      id: r.id,
      name: r.name,
      username: r.username,
      password: decrypt(r.password, key),
      usageCount: r.usage_count,
    }));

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
  const parsed = z
    .object({
      master: z.string(),
      id: z.number(),
      name: z.string(),
      username: z.string(),
      password: z.string(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues?.[0]?.message });
  }

  const { master, id, name, username, password } = parsed.data;

  if (!(await verifyMaster(master))) {
    return res.status(401).send("Unauthorized");
  }

  const key = deriveKey(master, SALT);
  const enc = encrypt(password, key);

  db.run("UPDATE vault SET name = ?, username = ?, password = ? WHERE id = ?", [
    name,
    username,
    enc,
    id,
  ]);

  return res.json({ success: true });
};
