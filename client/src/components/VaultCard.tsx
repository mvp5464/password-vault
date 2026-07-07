import { deleteEntry, useEntry } from "@/api";
import { useState } from "react";
import {
  Trash2,
  Copy,
  Eye,
  EyeOff,
  ShieldCheck,
  CreditCard,
  IdCard,
  StickyNote,
  KeyRound,
  Edit3,
  Check,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils"; // shadcn utility for merging classes
import type { VaultEntryType, ItemType } from "@/utils/types";

const TYPE_ICON: Record<ItemType, LucideIcon> = {
  login: ShieldCheck,
  card: CreditCard,
  id: IdCard,
  note: StickyNote,
  custom: KeyRound,
};

// Show only the last 4 digits when a card number is masked.
function maskCardNumber(num: string) {
  const digits = num.replace(/\s+/g, "");
  if (digits.length <= 4) return "••••";
  return "•••• •••• •••• " + digits.slice(-4);
}

type VaultCardProps = {
  entry: VaultEntryType;
  master: string;
  isSelected: boolean;
  onEdit: () => void;
  onDeleted: () => void;
  onUsed?: (id: number) => void;
};

/**
 * Inline copyable text (used for non-sensitive fields like username).
 */
function CopyText({
  value,
  onCopy,
  className,
}: {
  value: string;
  onCopy?: () => void;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;

  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onCopy?.();
  };

  return (
    <div className="flex items-center gap-1 min-w-0">
      <p className={cn("text-xs text-slate-500 dark:text-slate-400 truncate", className)}>
        {value}
      </p>
      <Button
        variant="ghost"
        size="icon"
        title="Copy"
        className={cn(
          "h-5 w-5 shrink-0 transition-colors hover:bg-white dark:hover:bg-slate-800",
          copied ? "text-green-600 dark:text-green-400" : "text-slate-400",
        )}
        onClick={copy}
      >
        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      </Button>
    </div>
  );
}

/**
 * A masked value box with show/hide + copy — reused for every sensitive field
 * (password, CVV, PIN, card/ID number, secret custom fields). Copying counts
 * as a "use" via onCopy.
 */
function SecretField({
  label,
  value,
  maskedPreview,
  onCopy,
}: {
  label?: string;
  value: string;
  maskedPreview?: string; // shown instead of dots when hidden (e.g. last-4)
  onCopy?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onCopy?.();
  };

  return (
    <div className="space-y-1">
      {label && (
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 ml-1">
          {label}
        </span>
      )}
      <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-3 flex items-center justify-between border border-slate-100 dark:border-slate-800 transition-colors">
        <code className="text-sm font-mono font-medium text-slate-700 dark:text-slate-300 break-all mr-2">
          {visible ? value : (maskedPreview ?? "••••••••••••")}
        </code>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 md:h-8 md:w-8 hover:bg-white dark:hover:bg-slate-800"
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? (
              <EyeOff className="w-4 h-4 text-slate-500" />
            ) : (
              <Eye className="w-4 h-4 text-slate-500" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-9 w-9 md:h-8 md:w-8 transition-colors hover:bg-white dark:hover:bg-slate-800",
              copied ? "text-green-600 dark:text-green-400" : "text-slate-500",
            )}
            onClick={copy}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** A non-sensitive labeled line (e.g. expiry, dates, network). */
function PlainField({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-baseline justify-between gap-2 text-sm px-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
        {label}
      </span>
      <span className="text-slate-700 dark:text-slate-300 truncate text-right">
        {value}
      </span>
    </div>
  );
}

export function VaultCard({
  entry,
  master,
  isSelected,
  onEdit,
  onDeleted,
  onUsed,
}: VaultCardProps) {
  const Icon = TYPE_ICON[entry.type];

  // Fire-and-forget usage increment; also lets the parent bump its local copy
  // so "Most used" sorting reacts immediately.
  const registerUse = () => {
    useEntry(master, entry.id).catch(() => {});
    onUsed?.(entry.id);
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this item?")) {
      await deleteEntry(master, entry.id);
      onDeleted();
    }
  };

  // Per-type subtitle shown under the name.
  const subtitle = (() => {
    switch (entry.type) {
      case "login":
        return <CopyText value={entry.username} onCopy={registerUse} />;
      case "card":
        return (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {[entry.network, entry.cardholder].filter(Boolean).join(" · ")}
          </p>
        );
      case "id":
        return (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {[entry.docType, entry.fullName].filter(Boolean).join(" · ")}
          </p>
        );
      case "custom":
        return (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {entry.fields.length} field{entry.fields.length === 1 ? "" : "s"}
          </p>
        );
      default:
        return null;
    }
  })();

  return (
    <Card
      className={cn(
        "group transition-all duration-200 border-slate-200 dark:border-slate-800 bg-card",
        isSelected
          ? "ring-2 ring-primary border-transparent shadow-lg scale-[1.01]"
          : "hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md",
      )}
    >
      <CardContent className="p-4 md:p-5">
        <div className="flex justify-between items-start gap-2 mb-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="shrink-0 bg-primary/10 dark:bg-primary/20 p-2.5 rounded-xl">
              <Icon className="w-5 h-5 text-primary" />
            </div>

            <div className="overflow-hidden">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {entry.name}
                </h3>
                {entry.usageCount > 0 && (
                  <span className="shrink-0 text-[10px] font-medium text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 rounded-full px-1.5 py-0.5">
                    {entry.usageCount}×
                  </span>
                )}
              </div>
              {subtitle}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-500 hover:text-primary dark:text-slate-400"
              onClick={onEdit}
            >
              <Edit3 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDelete}
              className="h-8 w-8 text-slate-500 hover:text-destructive dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Type-specific body */}
        <div className="space-y-3">
          {entry.type === "login" && (
            <SecretField value={entry.password} onCopy={registerUse} />
          )}

          {entry.type === "card" && (
            <>
              <SecretField
                label="Card Number"
                value={entry.number}
                maskedPreview={maskCardNumber(entry.number)}
                onCopy={registerUse}
              />
              <div className="grid grid-cols-2 gap-2">
                <PlainField label="Expiry" value={entry.expiry} />
                <PlainField label="Network" value={entry.network} />
              </div>
              {entry.cvv && (
                <SecretField label="CVV" value={entry.cvv} onCopy={registerUse} />
              )}
              {entry.pin && (
                <SecretField label="PIN" value={entry.pin} onCopy={registerUse} />
              )}
            </>
          )}

          {entry.type === "id" && (
            <>
              {entry.docType && (
                <Badge variant="secondary" className="mb-1">
                  {entry.docType}
                </Badge>
              )}
              <SecretField
                label="ID Number"
                value={entry.idNumber}
                onCopy={registerUse}
              />
              <PlainField label="Name" value={entry.fullName} />
              <div className="grid grid-cols-2 gap-2">
                <PlainField label="Issued" value={entry.issueDate} />
                <PlainField label="Expires" value={entry.expiryDate} />
              </div>
              <PlainField label="Authority" value={entry.authority} />
            </>
          )}

          {entry.type === "note" && (
            <NoteBody content={entry.content} onCopy={registerUse} />
          )}

          {entry.type === "custom" &&
            entry.fields.map((f, i) =>
              f.secret ? (
                <SecretField
                  key={i}
                  label={f.label}
                  value={f.value}
                  onCopy={registerUse}
                />
              ) : (
                <div key={i} className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 ml-1">
                    {f.label}
                  </span>
                  <CopyText
                    value={f.value}
                    onCopy={registerUse}
                    className="text-sm text-slate-700 dark:text-slate-300"
                  />
                </div>
              ),
            )}
        </div>
      </CardContent>
    </Card>
  );
}

/** Secure note: preview collapsed, full text on reveal, with copy. */
function NoteBody({
  content,
  onCopy,
}: {
  content: string;
  onCopy?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onCopy?.();
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-3 border border-slate-100 dark:border-slate-800">
      <p
        className={cn(
          "text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words",
          !expanded && "line-clamp-2",
        )}
      >
        {content}
      </p>
      <div className="flex items-center gap-3 mt-2">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="text-[11px] font-bold text-primary hover:underline"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
        <button
          type="button"
          onClick={copy}
          className={cn(
            "text-[11px] font-bold flex items-center gap-1 hover:underline",
            copied ? "text-green-600 dark:text-green-400" : "text-slate-500",
          )}
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          Copy
        </button>
      </div>
    </div>
  );
}
