import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ApiError } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function LoginPage() {
  const { login, user, loading } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      const me = await login(email, password);
      nav(me.role === "tutor" ? "/tutor" : "/student", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-lg">
      <Card title="Welcome back" subtitle="JWT auth — minimal, fast, and predictable.">
        <form className="space-y-4" onSubmit={onSubmit}>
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
              autoComplete="current-password"
              required
            />
          </div>

          {error ? <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}

          <Button type="submit" className="w-full !py-3" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>

          <div className="text-center text-sm text-slate-400">
            New here?{" "}
            <Link className="font-semibold text-indigo-200 hover:text-white" to="/register">
              Create an account
            </Link>
          </div>
        </form>
      </Card>
    </motion.div>
  );
}
