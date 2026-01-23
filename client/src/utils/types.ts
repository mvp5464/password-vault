export interface VaultEntryType {
  id: number;
  name: string;
  username: string;
  password: string;
}

export interface EntryFormPropsType {
  master: string;
  onSaved: () => void;
  selected: VaultEntryType | null;
  onUpdated: () => void;
  onCancel: () => void;
}
