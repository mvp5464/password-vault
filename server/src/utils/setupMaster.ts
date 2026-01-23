// setupMaster.ts
import { password } from "bun";
import { db } from "../config/db";

export async function setMasterPassword(plain: string) {
  const hash = await password.hash(plain, {
    algorithm: "argon2id",
  });

  db.run(
    `
    INSERT OR REPLACE INTO master_password (id, password_hash, created_at)
    VALUES (1, ?, ?)
    `,
    [hash, Date.now()],
  );
}

await setMasterPassword(""); //==> Set and then empty the master password
console.log("Master password has been set.");
