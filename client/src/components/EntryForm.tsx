import { addEntry, updateEntry } from "@/api";
import { useState, useEffect } from "react";
import { Plus, Key, Eye, EyeOff, RefreshCw, X } from "lucide-react";
import type { EntryFormPropsType } from "@/utils/types";

// components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function EntryForm({
  master,
  selected,
  onSaved,
  onCancel,
  onUpdated,
}: EntryFormPropsType) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (selected) {
      setName(selected.name);
      setUsername(selected.username);
      setPassword(selected.password);
    } else {
      setName("");
      setUsername("");
      setPassword("");
    }
  }, [selected]);

  const generatePassword = () => {
    const chars =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    const generated = Array.from({ length: 16 }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length)),
    ).join("");
    setPassword(generated);
    setShowPassword(true);
  };

  const handleSave = async () => {
    if (!name || !password) return; // Basic validation

    if (selected) {
      await updateEntry({ master, id: selected.id, name, username, password });
      onUpdated();
    } else {
      await addEntry({ master, name, username, password });
      // selected is already null here, so the useEffect won't re-run —
      // clear the inputs explicitly after a successful add.
      setName("");
      setUsername("");
      setPassword("");
      setShowPassword(false);
      onSaved();
    }
  };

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
            {selected ? "Edit Entry" : "New Account"}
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
        {/* Service Name */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">
            Service Name
          </label>
          <Input
            placeholder="e.g. GitHub"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-primary"
          />
        </div>

        {/* Username */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">
            Username / Email
          </label>
          <Input
            placeholder="user@example.com"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          />
        </div>

        {/* Password with Generator & Toggle */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">
              Password
            </label>
            <button
              type="button"
              onClick={generatePassword}
              className="text-[10px] flex items-center gap-1 text-primary hover:underline font-bold"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              Generate
            </button>
          </div>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 pr-10 font-mono"
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full px-3 hover:bg-transparent text-slate-400"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-2">
          <Button
            className={cn(
              "w-full shadow-md transition-all active:scale-95",
              selected ? "bg-amber-600 hover:bg-amber-700" : "bg-primary",
            )}
            onClick={handleSave}
          >
            {selected ? "Save Changes" : "Add to Vault"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
