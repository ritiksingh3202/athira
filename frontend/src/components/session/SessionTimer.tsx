import { useEffect, useMemo, useState } from "react";
import { Timer } from "lucide-react";

const SESSION_MS = 60 * 60 * 1000;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function SessionTimer({ activatedAtIso }: { activatedAtIso: string | null | undefined }) {
  const endAt = useMemo(() => {
    if (!activatedAtIso) return null;
    const t = Date.parse(activatedAtIso);
    if (Number.isNaN(t)) return null;
    return t + SESSION_MS;
  }, [activatedAtIso]);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!endAt) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
        <Timer className="h-4 w-4 text-indigo-200" />
        Waiting to start
      </div>
    );
  }

  const remaining = Math.max(0, endAt - now);
  const mm = Math.floor(remaining / 60000);
  const ss = Math.floor((remaining % 60000) / 1000);
  const urgent = remaining < 5 * 60 * 1000;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
        urgent ? "border-rose-500/30 bg-rose-500/10 text-rose-100" : "border-white/10 bg-white/5 text-slate-200"
      }`}
    >
      <Timer className={`h-4 w-4 ${urgent ? "text-rose-200" : "text-indigo-200"}`} />
      {pad(mm)}:{pad(ss)} left
    </div>
  );
}
