import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CalendarClock, ExternalLink } from "lucide-react";
import { ApiError, api, type Session } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";

export function StudentDashboardPage() {
  const { token } = useAuth();
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [when, setWhen] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 30);
    return d.toISOString().slice(0, 16);
  });

  async function refresh() {
    if (!token) return;
    setError(null);
    try {
      setSessions(await api.mySessions(token));
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to load sessions");
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const upcoming = useMemo(() => sessions ?? [], [sessions]);

  async function requestSession() {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const iso = new Date(when).toISOString();
      await api.requestSession(token, iso);
      await refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Could not request session");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Student dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Request a session, track status, and jump into the dual-pane room once a tutor accepts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Request a session" subtitle="Pick a time — tutors see it in their queue." className="lg:col-span-1">
          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-300" htmlFor="when">
              Scheduled time
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/40 px-3 py-2">
              <CalendarClock className="h-4 w-4 text-indigo-200" />
              <input
                id="when"
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className="w-full bg-transparent text-sm text-white outline-none"
              />
            </div>
            <Button className="w-full !py-3" onClick={requestSession} disabled={busy}>
              {busy ? "Submitting…" : "Request session"}
            </Button>
            {error ? <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}
          </div>
        </Card>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-2">
          <Card title="Your sessions" subtitle="Pending sessions become active after tutor acceptance.">
            {sessions === null ? (
              <Spinner label="Loading sessions…" />
            ) : upcoming.length === 0 ? (
              <div className="text-sm text-slate-400">No sessions yet — request one on the left.</div>
            ) : (
              <div className="space-y-3">
                {upcoming.map((s) => (
                  <div key={s.id} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-white">{new Date(s.scheduled_time).toLocaleString()}</div>
                      <div className="mt-1 text-xs text-slate-400">
                        Status: <span className="font-semibold text-slate-200">{s.status}</span>
                        {s.tutor_name ? (
                          <>
                            {" "}
                            • Tutor: <span className="font-semibold text-slate-200">{s.tutor_name}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {s.status === "active" ? (
                        <Link
                          to={`/session/${s.id}`}
                          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950"
                        >
                          Enter room <ExternalLink className="h-4 w-4" />
                        </Link>
                      ) : (
                        <span className="inline-flex items-center rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-2 text-xs font-semibold text-slate-300">
                          Waiting for tutor
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
