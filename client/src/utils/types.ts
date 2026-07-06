export type ItemType = "login" | "card" | "id" | "note" | "custom";

export interface CustomFieldType {
  label: string;
  value: string;
  secret?: boolean;
}

interface BaseEntry {
  id: number;
  name: string;
  usageCount: number;
}

export interface LoginEntry extends BaseEntry {
  type: "login";
  username: string;
  password: string;
}

export interface CardEntry extends BaseEntry {
  type: "card";
  cardholder: string;
  number: string;
  expiry: string;
  cvv: string;
  network?: string;
  pin?: string;
}

export interface IdEntry extends BaseEntry {
  type: "id";
  docType: string;
  fullName: string;
  idNumber: string;
  issueDate?: string;
  expiryDate?: string;
  authority?: string;
}

export interface NoteEntry extends BaseEntry {
  type: "note";
  content: string;
}

export interface CustomEntry extends BaseEntry {
  type: "custom";
  fields: CustomFieldType[];
}

export type VaultEntryType =
  | LoginEntry
  | CardEntry
  | IdEntry
  | NoteEntry
  | CustomEntry;

export interface EntryFormPropsType {
  master: string;
  onSaved: () => void;
  selected: VaultEntryType | null;
  newType: ItemType;
  onTypeChange: (type: ItemType) => void;
  onUpdated: () => void;
  onCancel: () => void;
}

export const ITEM_TYPE_META: Record<
  ItemType,
  { label: string; plural: string }
> = {
  login: { label: "Login", plural: "Logins" },
  card: { label: "Card", plural: "Cards" },
  id: { label: "ID", plural: "IDs" },
  note: { label: "Note", plural: "Notes" },
  custom: { label: "Custom", plural: "Custom" },
};
