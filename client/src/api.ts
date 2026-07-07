import type { VaultEntryType } from "@/utils/types";

const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/password/api/v1";

// Distributes Omit across each union member so type-specific fields survive.
type DistributiveOmit<T, K extends keyof any> = T extends unknown
  ? Omit<T, K>
  : never;

// The editable fields of an entry (everything except server-managed ones).
type EntryFields = DistributiveOmit<VaultEntryType, "id" | "usageCount">;

export type AddEntryPayload = EntryFields & { master: string };
export type UpdateEntryPayload = EntryFields & { master: string; id: number };

export async function login(master: string) {
  const res = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: master }),
  });

  return res.json();
}

export async function addEntry(data: AddEntryPayload) {
  const res = await fetch(`${BASE_URL}/add`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  return res.json();
}

export async function listEntries(master: string) {
  const res = await fetch(`${BASE_URL}/list`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ master }),
  });

  if (!res.ok) {
    throw new Error("Failed to fetch vault entries");
  }

  return res.json();
}

export async function deleteEntry(master: string, id: number) {
  const res = await fetch(`${BASE_URL}/delete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ master, id }),
  });
  return res.json();
}

export async function useEntry(master: string, id: number) {
  const res = await fetch(`${BASE_URL}/use`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ master, id }),
  });
  return res.json();
}

export async function updateEntry(data: UpdateEntryPayload) {
  const res = await fetch(`${BASE_URL}/update`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}
