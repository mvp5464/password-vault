import { login, listEntries } from "@/api";
import { useState, useMemo, useEffect } from "react";
import {
  loadSession,
  saveSession,
  clearSession,
  SESSION_TTL_DAYS,
} from "@/utils/session";
import { Search, Lock, ShieldCheck, PlusCircle, ArrowUpDown } from "lucide-react";
import type { VaultEntryType, ItemType } from "@/utils/types";
import { cn } from "@/lib/utils";

// components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EntryForm } from "@/components/EntryForm";
import { VaultCard } from "@/components/VaultCard";
import { IstClock } from "@/components/IstClock";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Navbar } from "./Navbar";

type SortOption = "first-added" | "recent" | "most-used" | "name";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "first-added", label: "First added" },
  { value: "recent", label: "Recently added" },
  { value: "most-used", label: "Most used" },
  { value: "name", label: "Name (A–Z)" },
];

type TypeFilter = "all" | ItemType;

const TYPE_TABS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "login", label: "Logins" },
  { value: "card", label: "Cards" },
  { value: "id", label: "IDs" },
  { value: "note", label: "Notes" },
  { value: "custom", label: "Custom" },
];

// Non-sensitive text used for search. Deliberately excludes secrets
// (passwords, card/ID numbers, CVV/PIN) so they never leak via filtering.
function entryHaystack(entry: VaultEntryType): string {
  const parts: string[] = [entry.name];
  switch (entry.type) {
    case "login":
      parts.push(entry.username);
      break;
    case "card":
      parts.push(entry.cardholder, entry.network ?? "");
      break;
    case "id":
      parts.push(entry.docType, entry.fullName, entry.authority ?? "");
      break;
    case "note":
      parts.push(entry.content);
      break;
    case "custom":
      parts.push(...entry.fields.map((f) => f.label));
      break;
  }
  return parts.join(" ").toLowerCase();
}

export default function Dashboard() {
  const [master, setMaster] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [remember, setRemember] = useState(false);
  const [vault, setVault] = useState<VaultEntryType[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("first-added");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [newType, setNewType] = useState<ItemType>("login");
  const [selectedEntry, setSelectedEntry] = useState<VaultEntryType | null>(
    null,
  );

  const fetchVault = async (m: string = master) => {
    const entries = await listEntries(m);
    setVault(entries);
  };

  const handleLogin = async () => {
    // `master` is the wrapped input "<date+2><base><hour+1>"; the server gate
    // verifies and strips it. Everything after login uses the stripped base,
    // since data endpoints derive the encryption key from it.
    const res = await login(master);
    if (res.success) {
      const base = master.slice(2, -2);
      setMaster(base);
      setLoggedIn(true);
      // Only persist if the user opted in; otherwise clear any prior session.
      if (remember) await saveSession(base);
      else clearSession();
      fetchVault(base);
    }
  };

  const handleLogout = () => {
    setLoggedIn(false);
    setMaster("");
    setRemember(false);
    setVault([]);
    clearSession();
  };

  // Restore a remembered session on load. The stored value is the base master;
  // since `/login` now requires the time-wrapped form, we re-verify by fetching
  // the vault directly (listEntries throws on 401). Remember-me is an explicit
  // trusted-device opt-in, so it intentionally bypasses the fresh-login gate.
  useEffect(() => {
    (async () => {
      const stored = await loadSession();
      if (!stored) return;
      try {
        const entries = await listEntries(stored);
        setMaster(stored);
        setRemember(true);
        setLoggedIn(true);
        saveSession(stored); // sliding window: renew expiry on each visit
        setVault(entries);
      } catch {
        clearSession();
      }
    })();
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Optimistically bump the local usage count so "Most used" reorders
  // immediately, without waiting for a refetch.
  const handleUsed = (id: number) => {
    setVault((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? { ...entry, usageCount: entry.usageCount + 1 }
          : entry,
      ),
    );
  };

  const filteredVault = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const filtered = vault.filter(
      (entry) =>
        (typeFilter === "all" || entry.type === typeFilter) &&
        entryHaystack(entry).includes(q),
    );

    const sorted = [...filtered];
    switch (sortBy) {
      case "most-used":
        sorted.sort((a, b) => b.usageCount - a.usageCount || a.id - b.id);
        break;
      case "recent":
        sorted.sort((a, b) => b.id - a.id);
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "first-added":
      default:
        sorted.sort((a, b) => a.id - b.id);
        break;
    }
    return sorted;
  }, [vault, searchQuery, sortBy, typeFilter]);

  // Per-type counts for the tab badges.
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: vault.length };
    for (const entry of vault) {
      counts[entry.type] = (counts[entry.type] ?? 0) + 1;
    }
    return counts;
  }, [vault]);

  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
        <Navbar loggedIn={false} onLogout={() => {}} />

        <div className="flex items-center justify-center p-4 h-[calc(100vh-64px)]">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 dark:brightness-50 pointer-events-none"></div>

          <Card className="w-full max-w-md shadow-2xl border-t-4 border-t-primary bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm dark:border-slate-800 relative z-10">
            <CardHeader className="space-y-1 text-center">
              <div className="mx-auto bg-primary/10 dark:bg-primary/20 w-16 h-16 rounded-2xl flex items-center justify-center mb-4 rotate-3 hover:rotate-0 transition-transform duration-300">
                <Lock className="text-primary w-8 h-8" />
              </div>
              <CardTitle className="text-3xl font-bold tracking-tight dark:text-white">
                Unlock Vault
              </CardTitle>
              <CardDescription className="text-slate-500 dark:text-slate-400">
                Enter your master password to access your encrypted keys
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <IstClock />

              <div className="space-y-2">
                <Input
                  type="password"
                  placeholder="Master Password"
                  className="h-12 bg-white dark:bg-slate-900 dark:border-slate-700 focus-visible:ring-primary"
                  value={master}
                  onChange={(e) => setMaster(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer select-none px-1">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-primary w-4 h-4"
                />
                Remember me for {SESSION_TTL_DAYS} days on this device
              </label>

              <Button
                className="w-full h-12 text-lg font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all active:scale-[0.98]"
                onClick={handleLogin}
              >
                Decrypt Data
              </Button>

              <div className="pt-4 flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                <ShieldCheck className="w-3 h-3" />
                End-to-End Encrypted
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    /* Apply dark mode responsive background and text colors to the root container */
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-300">
      {/* Navbar: We use your custom Navbar here instead of a plain header */}
      <Navbar loggedIn={loggedIn} onLogout={handleLogout} />

      <main className="flex-1 flex flex-col md:flex-row p-4 md:p-8 gap-8 max-w-7xl mx-auto w-full">
        {/* Left Column: Form Section */}
        <aside className="w-full md:w-80 shrink-0">
          <div className="sticky top-24 space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-semibold text-slate-700 dark:text-slate-300">
                Manage Entry
              </h2>
              {selectedEntry && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setSelectedEntry(null)}
                  className="h-auto p-0 text-primary dark:text-primary-foreground"
                >
                  Clear Selection
                </Button>
              )}
            </div>

            <EntryForm
              master={master}
              selected={selectedEntry}
              newType={newType}
              onTypeChange={setNewType}
              onSaved={() => {
                fetchVault();
                setSelectedEntry(null);
              }}
              onUpdated={() => {
                fetchVault();
                setSelectedEntry(null);
              }}
              onCancel={() => setSelectedEntry(null)}
            />
          </div>
        </aside>

        {/* Right Column: Vault Content */}
        <section className="flex-1 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold">Your Vault</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Securely store and manage your login credentials.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Search accounts..."
                  className="pl-10 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="relative shrink-0">
                <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  title="Sort entries"
                  className="h-9 appearance-none rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm pl-9 pr-8 text-sm text-slate-700 dark:text-slate-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <Separator className="bg-slate-200 dark:bg-slate-800" />

          {/* Type filter tabs */}
          <div className="flex flex-wrap gap-2">
            {TYPE_TABS.map((tab) => {
              const active = typeFilter === tab.value;
              const count = typeCounts[tab.value] ?? 0;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setTypeFilter(tab.value)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors border",
                    active
                      ? "bg-primary text-primary-foreground border-transparent shadow-sm"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "text-[10px] rounded-full px-1.5 py-0.5",
                      active
                        ? "bg-white/20"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-400",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredVault.map((entry) => (
              <VaultCard
                key={entry.id}
                entry={entry}
                master={master}
                isSelected={selectedEntry?.id === entry.id}
                onEdit={() => setSelectedEntry(entry)}
                onDeleted={fetchVault}
                onUsed={handleUsed}
              />
            ))}

            {/* Empty States: Updated with Dark Mode Support */}
            {filteredVault.length === 0 && vault.length > 0 && (
              <div className="col-span-full py-20 text-center bg-slate-100/50 dark:bg-slate-900/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                <Search className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
                <h3 className="font-medium">No matches found</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  Try adjusting your search terms.
                </p>
              </div>
            )}

            {vault.length === 0 && (
              <div className="col-span-full py-20 text-center bg-white dark:bg-slate-900 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 shadow-sm">
                <PlusCircle className="w-12 h-12 text-primary/40 mx-auto mb-4" />
                <h3 className="text-xl font-semibold">Your vault is empty</h3>
                <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-xs mx-auto">
                  Add your first password using the form on the left to keep it
                  safe.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
