import { addEntry, updateEntry } from "@/api";
import type { AddEntryPayload, UpdateEntryPayload } from "@/api";
import { useState, useEffect } from "react";
import { Plus, Key, Eye, EyeOff, RefreshCw, X, Trash2 } from "lucide-react";
import type {
  EntryFormPropsType,
  ItemType,
  CustomFieldType,
} from "@/utils/types";
import { ITEM_TYPE_META } from "@/utils/types";

// components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type FieldDef = {
  key: string;
  label: string;
  placeholder?: string;
  secret?: boolean; // render a show/hide eye toggle
  generate?: boolean; // render a "Generate" button
  textarea?: boolean;
  required?: boolean;
};

// Label/placeholder for the shared plaintext `name` field, per type.
const NAME_FIELD: Record<ItemType, { label: string; placeholder: string }> = {
  login: { label: "Service Name", placeholder: "e.g. GitHub" },
  card: { label: "Card Label", placeholder: "e.g. HDFC Debit" },
  id: { label: "Document Label", placeholder: "e.g. Passport" },
  note: { label: "Title", placeholder: "e.g. WiFi password" },
  custom: { label: "Title", placeholder: "e.g. Server access" },
};

// Type-specific scalar fields. `custom` is handled separately (repeatable rows).
const TYPE_FIELDS: Record<Exclude<ItemType, "custom">, FieldDef[]> = {
  login: [
    {
      key: "username",
      label: "Username / Email",
      placeholder: "user@example.com",
      required: true,
    },
    {
      key: "password",
      label: "Password",
      placeholder: "••••••••••••",
      secret: true,
      generate: true,
      required: true,
    },
  ],
  card: [
    { key: "cardholder", label: "Cardholder Name", placeholder: "JOHN DOE" },
    {
      key: "number",
      label: "Card Number",
      placeholder: "1234 5678 9012 3456",
      required: true,
    },
    { key: "expiry", label: "Expiry (MM/YY)", placeholder: "08/28" },
    { key: "cvv", label: "CVV", placeholder: "•••", secret: true },
    { key: "network", label: "Network", placeholder: "Visa / Mastercard" },
    { key: "pin", label: "PIN", placeholder: "••••", secret: true },
  ],
  id: [
    { key: "docType", label: "Document Type", placeholder: "Passport / License" },
    { key: "fullName", label: "Full Name", placeholder: "John Doe" },
    {
      key: "idNumber",
      label: "ID Number",
      placeholder: "X1234567",
      required: true,
    },
    { key: "issueDate", label: "Issue Date", placeholder: "2020-01-01" },
    { key: "expiryDate", label: "Expiry Date", placeholder: "2030-01-01" },
    { key: "authority", label: "Issuing Authority", placeholder: "Govt. of ..." },
  ],
  note: [
    {
      key: "content",
      label: "Note",
      placeholder: "Write your secure note...",
      textarea: true,
      required: true,
    },
  ],
};

const TYPE_ORDER: ItemType[] = ["login", "card", "id", "note", "custom"];

function generatePassword() {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
  return Array.from({ length: 16 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length)),
  ).join("");
}

export function EntryForm({
  master,
  selected,
  newType,
  onTypeChange,
  onSaved,
  onCancel,
  onUpdated,
}: EntryFormPropsType) {
  const isEditing = !!selected;
  const type: ItemType = selected ? selected.type : newType;

  const [name, setName] = useState("");
  // All scalar type-specific fields, keyed by field key.
  const [values, setValues] = useState<Record<string, string>>({});
  const [customFields, setCustomFields] = useState<CustomFieldType[]>([
    { label: "", value: "", secret: false },
  ]);
  const [visible, setVisible] = useState<Record<string, boolean>>({});

  // Populate when editing, reset when adding / switching type.
  useEffect(() => {
    setVisible({});
    if (selected) {
      setName(selected.name);
      if (selected.type === "custom") {
        setCustomFields(
          selected.fields.length
            ? selected.fields
            : [{ label: "", value: "", secret: false }],
        );
        setValues({});
      } else {
        const rec = selected as unknown as Record<string, unknown>;
        const next: Record<string, string> = {};
        for (const f of TYPE_FIELDS[selected.type]) {
          next[f.key] = rec[f.key] != null ? String(rec[f.key]) : "";
        }
        setValues(next);
        setCustomFields([{ label: "", value: "", secret: false }]);
      }
    } else {
      setName("");
      setValues({});
      setCustomFields([{ label: "", value: "", secret: false }]);
    }
  }, [selected, newType]);

  const setValue = (key: string, val: string) =>
    setValues((prev) => ({ ...prev, [key]: val }));

  const toggleVisible = (key: string) =>
    setVisible((prev) => ({ ...prev, [key]: !prev[key] }));

  const updateCustom = (i: number, patch: Partial<CustomFieldType>) =>
    setCustomFields((prev) =>
      prev.map((f, idx) => (idx === i ? { ...f, ...patch } : f)),
    );

  const addCustomRow = () =>
    setCustomFields((prev) => [...prev, { label: "", value: "", secret: false }]);

  const removeCustomRow = (i: number) =>
    setCustomFields((prev) =>
      prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev,
    );

  // Assemble the type-specific entry body (payload minus the master password).
  // Returns null when minimal validation fails. The inferred union is cast to
  // the wire payload types in handleSave.
  const buildEntry = () => {
    if (!name.trim()) return null;

    switch (type) {
      case "login": {
        if (!values.password) return null;
        return {
          type,
          name,
          username: values.username ?? "",
          password: values.password ?? "",
        };
      }
      case "card": {
        if (!values.number) return null;
        return {
          type,
          name,
          cardholder: values.cardholder ?? "",
          number: values.number ?? "",
          expiry: values.expiry ?? "",
          cvv: values.cvv ?? "",
          network: values.network ?? "",
          pin: values.pin ?? "",
        };
      }
      case "id": {
        if (!values.idNumber) return null;
        return {
          type,
          name,
          docType: values.docType ?? "",
          fullName: values.fullName ?? "",
          idNumber: values.idNumber ?? "",
          issueDate: values.issueDate ?? "",
          expiryDate: values.expiryDate ?? "",
          authority: values.authority ?? "",
        };
      }
      case "note": {
        if (!values.content) return null;
        return { type, name, content: values.content ?? "" };
      }
      case "custom": {
        const cleaned = customFields.filter((f) => f.label.trim());
        if (!cleaned.length) return null;
        return { type, name, fields: cleaned };
      }
    }
  };

  const handleSave = async () => {
    const entry = buildEntry();
    if (!entry) return; // failed minimal validation

    if (selected) {
      await updateEntry({
        master,
        id: selected.id,
        ...entry,
      } as UpdateEntryPayload);
      onUpdated();
    } else {
      await addEntry({ master, ...entry } as AddEntryPayload);
      setName("");
      setValues({});
      setCustomFields([{ label: "", value: "", secret: false }]);
      setVisible({});
      onSaved();
    }
  };

  const nameMeta = NAME_FIELD[type];

  return (
    <Card
      className={cn(
        "transition-all duration-300 border-slate-200 dark:border-slate-800",
        selected
          ? "bg-amber-50/50 dark:bg-amber-950/10 border-amber-200 dark:border-amber-900/50"
          : "bg-white dark:bg-slate-950",
      )}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white">
            {selected ? (
              <Key className="w-5 h-5 text-amber-500" />
            ) : (
              <Plus className="w-5 h-5 text-primary" />
            )}
            {selected
              ? `Edit ${ITEM_TYPE_META[type].label}`
              : `New ${ITEM_TYPE_META[type].label}`}
          </div>
          {selected && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onCancel}
              className="h-8 w-8 rounded-full"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Item Type selector (locked while editing — type is fixed) */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">
            Item Type
          </label>
          <select
            value={type}
            disabled={isEditing}
            // The parent owns `newType`; bubble the chosen type up to it.
            onChange={(e) => onTypeChange(e.target.value as ItemType)}
            title="Item type"
            className={cn(
              "w-full h-9 appearance-none rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm text-slate-700 dark:text-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
              isEditing && "opacity-60 cursor-not-allowed",
            )}
          >
            {TYPE_ORDER.map((t) => (
              <option key={t} value={t}>
                {ITEM_TYPE_META[t].label}
              </option>
            ))}
          </select>
        </div>

        {/* Shared label / name */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">
            {nameMeta.label}
          </label>
          <Input
            placeholder={nameMeta.placeholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-primary"
          />
        </div>

        {/* Type-specific scalar fields */}
        {type !== "custom" &&
          TYPE_FIELDS[type].map((f) => (
            <div className="space-y-1.5" key={f.key}>
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">
                  {f.label}
                </label>
                {f.generate && (
                  <button
                    type="button"
                    onClick={() => {
                      setValue(f.key, generatePassword());
                      setVisible((p) => ({ ...p, [f.key]: true }));
                    }}
                    className="text-[10px] flex items-center gap-1 text-primary hover:underline font-bold"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    Generate
                  </button>
                )}
              </div>

              {f.textarea ? (
                <textarea
                  placeholder={f.placeholder}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValue(f.key, e.target.value)}
                  rows={5}
                  className="w-full rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary resize-y"
                />
              ) : (
                <div className="relative">
                  <Input
                    type={f.secret && !visible[f.key] ? "password" : "text"}
                    placeholder={f.placeholder}
                    value={values[f.key] ?? ""}
                    onChange={(e) => setValue(f.key, e.target.value)}
                    className={cn(
                      "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800",
                      f.secret && "pr-10 font-mono",
                    )}
                  />
                  {f.secret && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent text-slate-400"
                      onClick={() => toggleVisible(f.key)}
                    >
                      {visible[f.key] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}

        {/* Custom repeatable label/value rows */}
        {type === "custom" && (
          <div className="space-y-3">
            {customFields.map((f, i) => (
              <div
                key={i}
                className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-900/50"
              >
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Label"
                    value={f.label}
                    onChange={(e) => updateCustom(i, { label: e.target.value })}
                    className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeCustomRow(i)}
                    className="h-9 w-9 shrink-0 text-slate-400 hover:text-destructive"
                    title="Remove field"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="relative">
                  <Input
                    type={f.secret && !visible[`c${i}`] ? "password" : "text"}
                    placeholder="Value"
                    value={f.value}
                    onChange={(e) => updateCustom(i, { value: e.target.value })}
                    className={cn(
                      "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800",
                      f.secret && "pr-10 font-mono",
                    )}
                  />
                  {f.secret && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent text-slate-400"
                      onClick={() => toggleVisible(`c${i}`)}
                    >
                      {visible[`c${i}`] ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 ml-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!f.secret}
                    onChange={(e) => updateCustom(i, { secret: e.target.checked })}
                    className="accent-primary"
                  />
                  Hide this value (sensitive)
                </label>
              </div>
            ))}
            <button
              type="button"
              onClick={addCustomRow}
              className="text-xs flex items-center gap-1 text-primary hover:underline font-bold ml-1"
            >
              <Plus className="w-3 h-3" />
              Add field
            </button>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2">
          <Button
            className={cn(
              "w-full shadow-md transition-all active:scale-95",
              selected ? "bg-amber-600 hover:bg-amber-700" : "bg-primary",
            )}
            onClick={handleSave}
          >
            {selected
              ? "Save Changes"
              : `Add ${ITEM_TYPE_META[type].label} to Vault`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
