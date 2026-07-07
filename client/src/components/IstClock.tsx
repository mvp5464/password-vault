import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

// India Standard Time (UTC+5:30). Formatters are created once and reused.
const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/** Live clock showing the current India Standard Time, ticking every second. */
export function IstClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex items-center justify-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 py-2.5">
      <Clock className="w-4 h-4 text-primary shrink-0" />
      <div className="text-center leading-tight">
        <div className="font-mono text-lg font-semibold tabular-nums text-slate-800 dark:text-slate-100">
          {timeFmt.format(now)}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {dateFmt.format(now)} · IST · UTC+5:30
        </div>
      </div>
    </div>
  );
}
