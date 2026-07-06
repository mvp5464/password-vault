export interface VaultEntryType {
  id: number;
  name: string;
  username: string;
  password: string;
  usageCount: number;
}

export interface EntryFormPropsType {
  master: string;
  onSaved: () => void;
  selected: VaultEntryType | null;
  onUpdated: () => void;
  onCancel: () => void;
}
