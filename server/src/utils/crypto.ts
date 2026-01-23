import crypto from "crypto";

const ALGO = "aes-256-gcm";

export function deriveKey(master: string, salt: string) {
  return crypto.scryptSync(master, salt, 32);
}

export function encrypt(text: string, key: Buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(text, "utf8"),
    cipher.final(),
  ]);

  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decrypt(data: string, key: Buffer) {
  const buf = Buffer.from(data, "base64");
  const iv = buf.slice(0, 12);
  const tag = buf.slice(12, 28);
  const text = buf.slice(28);

  const decipher = crypto.createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);

  return decipher.update(text, undefined, "utf8") + decipher.final("utf8");
}
