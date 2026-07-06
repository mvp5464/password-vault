import { z } from "zod";

/**
 * Per-type field schemas. `name` is the plaintext label shared by every type.
 * For non-login types all of these fields are JSON-stringified and encrypted
 * into the `data` column; login keeps using the `username`/`password` columns.
 */
const LoginFields = z.object({
  type: z.literal("login"),
  name: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(1),
});

const CardFields = z.object({
  type: z.literal("card"),
  name: z.string().min(1),
  cardholder: z.string().default(""),
  number: z.string().min(1),
  expiry: z.string().default(""),
  cvv: z.string().default(""),
  network: z.string().optional().default(""),
  pin: z.string().optional().default(""),
});

const IdFields = z.object({
  type: z.literal("id"),
  name: z.string().min(1),
  docType: z.string().default(""),
  fullName: z.string().default(""),
  idNumber: z.string().min(1),
  issueDate: z.string().optional().default(""),
  expiryDate: z.string().optional().default(""),
  authority: z.string().optional().default(""),
});

const NoteFields = z.object({
  type: z.literal("note"),
  name: z.string().min(1),
  content: z.string().min(1),
});

const CustomFields = z.object({
  type: z.literal("custom"),
  name: z.string().min(1),
  fields: z
    .array(
      z.object({
        label: z.string().min(1),
        value: z.string().default(""),
        secret: z.boolean().optional().default(false),
      }),
    )
    .min(1),
});

const master = z.string().min(8);

/** Add: master + a discriminated-union entry body. */
export const CreateEntrySchema = z.discriminatedUnion("type", [
  LoginFields.extend({ master }),
  CardFields.extend({ master }),
  IdFields.extend({ master }),
  NoteFields.extend({ master }),
  CustomFields.extend({ master }),
]);

/** Update: same as create but also requires the row id. */
export const UpdateEntrySchema = z.discriminatedUnion("type", [
  LoginFields.extend({ master, id: z.number() }),
  CardFields.extend({ master, id: z.number() }),
  IdFields.extend({ master, id: z.number() }),
  NoteFields.extend({ master, id: z.number() }),
  CustomFields.extend({ master, id: z.number() }),
]);

export const LoginSchema = z.object({
  password: z.string(),
});
