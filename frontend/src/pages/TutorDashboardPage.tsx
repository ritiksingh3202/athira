import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Inbox } from "lucide-react";
import { ApiError, api, type Session } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";

export function TutorDashboardPage() {
  const { token } = useAuth();
  const [pending, setPending] = useState<Session[] | null>(null);
  const [mine, setMine] = useState<Session[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refresh() {
    if (!token) return;
    setError(null);
    try {
      const [p, m] = await Promise.all([api.pendingRequests(token), api.mySessions(token)]);
      setPending(p);
      setMine(m);
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to load dashboard");
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function accept(id: string) {
    if (!token) return;
    setBusyId(id);
    setError(null);
    try {
      await api.acceptSession(token, id);
      await refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Could not accept session");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Tutor dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Accept incoming requests, then join the live room to run the Logic Mirror and Cognitive Anchor with your student.
        </p>
      </div>

      {error ? <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card title="Incoming requests" subtitle="First-accept wins for this MVP queue model." right={<Inbox className="h-5 w-5 text-indigo-200" />}>
            {pending === null ? (
              <Spinner label="Loading queue…" />
            ) : pending.length === 0 ? (
              <div className="text-sm text-slate-400">No pending requests right now.</div>
            ) : (
              <div className="space-y-3">
                {pending.map((s) => (
                  <div key={s.id} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-white">{new Date(s.scheduled_time).toLocaleString()}</div>
                      <div className="mt-1 text-xs text-slate-400">
                        Student: <span className="font-semibold text-slate-200">{s.student_name ?? `User #${s.student_id}`}</span>
                      </div>
                    </div>
                    <Button className="!py-3" onClick={() => accept(s.id)} disabled={busyId === s.id}>
                      {busyId === s.id ? "Accepting…" : "Accept session"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card title="Your live sessions" subtitle="Active sessions link straight into the dual-pane room." right={<CheckCircle2 className="h-5 w-5 text-cyan-200" />}>
            {mine === null ? (
              <Spinner label="Loading sessions…" />
            ) : mine.length === 0 ? (
              <div className="text-sm text-slate-400">No sessions assigned yet.</div>
            ) : (
              <div className="space-y-3">
                {mine.map((s) => (
                  <div key={s.id} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-white">{new Date(s.scheduled_time).toLocaleString()}</div>
                      <div className="mt-1 text-xs text-slate-400">
                        Status: <span className="font-semibold text-slate-200">{s.status}</span> • Student:{" "}
                        <span className="font-semibold text-slate-200">{s.student_name ?? `#${s.student_id}`}</span>
                      </div>
                    </div>
                    {s.status === "active" ? (
                      <Link
                        to={`/session/${s.id}`}
                        className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950"
                      >
                        Enter room
                      </Link>
                    ) : (
                      <span className="text-xs font-semibold text-slate-500">Not joinable</span>
                    )}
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
