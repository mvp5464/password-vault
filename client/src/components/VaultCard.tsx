import { deleteEntry, useEntry } from "@/api";
import { useState } from "react";
import {
  Trash2,
  Copy,
  Eye,
  EyeOff,
  ShieldCheck,
  Edit3,
  Check,
} from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils"; // shadcn utility for merging classes

export function VaultCard({
  entry,
  master,
  isSelected,
  onEdit,
  onDeleted,
  onUsed,
}: any) {
  const [visible, setVisible] = useState(false);
  const [copiedField, setCopiedField] = useState<"username" | "password" | null>(
    null,
  );

  const copyToClipboard = (text: string, field: "username" | "password") => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000); // Reset icon after 2s

    // Only copying the password counts as a "use". Increment server-side
    // (fire-and-forget) and let the parent update its local copy so
    // "Most used" sorting reacts immediately.
    if (field === "password") {
      useEntry(master, entry.id).catch(() => {});
      onUsed?.(entry.id);
    }
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this account?")) {
      await deleteEntry(master, entry.id);
      onDeleted();
    }
  };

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
            {/* Service Icon Placeholder */}
            <div className="shrink-0 bg-primary/10 dark:bg-primary/20 p-2.5 rounded-xl">
              <ShieldCheck className="w-5 h-5 text-primary" />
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
              <div className="flex items-center gap-1">
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {entry.username}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Copy username"
                  className={cn(
                    "h-5 w-5 shrink-0 transition-colors hover:bg-white dark:hover:bg-slate-800",
                    copiedField === "username"
                      ? "text-green-600 dark:text-green-400"
                      : "text-slate-400",
                  )}
                  onClick={() => copyToClipboard(entry.username, "username")}
                >
                  {copiedField === "username" ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </Button>
              </div>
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

        {/* Password Display Box */}
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-3 flex items-center justify-between border border-slate-100 dark:border-slate-800 transition-colors">
          <code className="text-sm font-mono font-medium text-slate-700 dark:text-slate-300 break-all mr-2">
            {visible ? entry.password : "••••••••••••"}
          </code>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 md:h-8 md:w-8 hover:bg-white dark:hover:bg-slate-800"
              onClick={() => setVisible(!visible)}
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
                copiedField === "password"
                  ? "text-green-600 dark:text-green-400"
                  : "text-slate-500",
              )}
              onClick={() => copyToClipboard(entry.password, "password")}
            >
              {copiedField === "password" ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
