import { z } from "zod";

export const CreateEntrySchema = z.object({
  master: z.string().min(8),
  name: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(1),
});

export const LoginSchema = z.object({
  password: z.string(),
});
