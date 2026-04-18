import { motion } from "framer-motion";
import { ArrowRight, SplitSquareHorizontal, Workflow } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function HomePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-10">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200">
          Athira Low Prep Championship Project
          <span className="text-slate-500">•</span>
          Real-time tutoring MVP
        </div>
        <h1 className="max-w-3xl font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          A dual-pane classroom where presence meets shared cognition.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-slate-300">
          Students request sessions, tutors accept, and everyone lands in a synchronized workspace: live Python execution, a shared
          terminal, and a cognitive anchor graph that crystallizes concepts as you teach.
        </p>
        <div className="flex flex-wrap gap-3">
          {user ? (
            <Link to={user.role === "tutor" ? "/tutor" : "/student"}>
              <Button className="!rounded-full !px-5">
                Go to dashboard <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/register">
                <Button className="!rounded-full !px-5">
                  Get started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="ghost" className="!rounded-full !px-5">
                  Log in
                </Button>
              </Link>
            </>
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card
          title="Logic Mirror"
          subtitle="Monaco + shared runs + terminal output over WebSockets."
          right={<SplitSquareHorizontal className="h-5 w-5 text-indigo-200" />}
        >
          <ul className="space-y-2 text-sm text-slate-300">
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-300/80" />
              Optimistic typing with debounced `code_update` fan-out.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-300/80" />
              `run_code` executes safely on the server with a hard timeout.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-300/80" />
              `output_update` keeps both panes aligned on the same truth.
            </li>
          </ul>
        </Card>

        <Card
          title="Cognitive Anchor"
          subtitle="Keyword graph + click-to-explain anchored to the session transcript."
          right={<Workflow className="h-5 w-5 text-cyan-200" />}
        >
          <ul className="space-y-2 text-sm text-slate-300">
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-300/80" />
              `graph_update` broadcasts nodes/edges derived from captured text.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-300/80" />
              React Flow visualization with lightweight layout for clarity.
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-300/80" />
              Built for demos now, ready for richer NLP later.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
