import dotenv from "dotenv";
dotenv.config();
import { password as bunPassword } from "bun";
import { db } from "../config/db";

export async function verifyMaster(input: string): Promise<boolean> {
  const row = db
    .query(`SELECT password_hash FROM master_password WHERE id = 1`)
    .get() as { password_hash?: string };

  if (!row?.password_hash) return false;

  return await bunPassword.verify(input, row.password_hash);
}
