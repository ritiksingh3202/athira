import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ApiError, type Role } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function RegisterPage() {
  const { register, user, loading } = useAuth();
  const nav = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) nav(user.role === "tutor" ? "/tutor" : "/student", { replace: true });
  }, [loading, user, nav]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const me = await register({ email, password, full_name: fullName, role });
      nav(me.role === "tutor" ? "/tutor" : "/student", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg">
      <Card title="Create your workspace" subtitle="Pick a role — you can always register a second account for demos.">
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300" htmlFor="name">
              Full name
            </label>
            <input
              id="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white outline-none ring-indigo-400/0 transition focus:ring-2"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white outline-none ring-indigo-400/0 transition focus:ring-2"
              autoComplete="email"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white outline-none ring-indigo-400/0 transition focus:ring-2"
              autoComplete="new-password"
              required
              minLength={6}
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Role</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                  role === "student" ? "border-indigo-400/40 bg-indigo-500/10 text-white" : "border-white/10 bg-white/5 text-slate-300"
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setRole("tutor")}
                className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                  role === "tutor" ? "border-cyan-400/40 bg-cyan-400/10 text-white" : "border-white/10 bg-white/5 text-slate-300"
                }`}
              >
                Tutor
              </button>
            </div>
          </div>

          {error ? <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}

          <Button type="submit" className="w-full !py-3" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </Button>

          <div className="text-center text-sm text-slate-400">
            Already have an account?{" "}
            <Link className="font-semibold text-indigo-200 hover:text-white" to="/login">
              Log in
            </Link>
          </div>
        </form>
      </Card>
    </motion.div>
  );
}
