import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, WifiOff } from "lucide-react";
import { ApiError, api, type Session, type User } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";
import { useSessionSocket, type WsInbound } from "@/hooks/useSessionSocket";
import { KnowledgeGraph, type GraphPayload } from "@/components/session/KnowledgeGraph";
import { LogicMirror } from "@/components/session/LogicMirror";
import { SessionTimer } from "@/components/session/SessionTimer";
import { VideoPanel } from "@/components/session/VideoPanel";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";

const EMPTY_GRAPH: GraphPayload = { nodes: [], edges: [] };

export function SessionRoomPage() {
  const { sessionId } = useParams();
  const { token, user } = useAuth();

  const [session, setSession] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [output, setOutput] = useState("");
  const [graph, setGraph] = useState<GraphPayload>(EMPTY_GRAPH);
  const [running, setRunning] = useState(false);

  const codeRef = useRef("");
  const lastSentCode = useRef("");

  const [peerTyping, setPeerTyping] = useState(false);
  const [peerTypingPulse, setPeerTypingPulse] = useState(0);
  const typingPeerLabel = useRef<string>("Peer");

  const sessionRef = useRef<Session | null>(null);
  const userRef = useRef<User | null>(null);
  sessionRef.current = session;
  userRef.current = user;

  const onWsInbound = useCallback((lastMessage: WsInbound) => {
    if (lastMessage.type === "state_sync") {
      setCode(lastMessage.payload.code ?? "");
      lastSentCode.current = lastMessage.payload.code ?? "";
      setOutput(lastMessage.payload.output ?? "");
      const g = lastMessage.payload.graph as GraphPayload | undefined;
      setGraph(g && typeof g === "object" ? g : EMPTY_GRAPH);
      return;
    }

    if (lastMessage.type === "code_update") {
      const incoming = lastMessage.payload.code;
      if (incoming === codeRef.current) return;
      lastSentCode.current = incoming;
      setCode(incoming);
      return;
    }

    if (lastMessage.type === "output_update") {
      setRunning(false);
      setOutput(lastMessage.payload.combined ?? `${lastMessage.payload.stdout}${lastMessage.payload.stderr}`);
      return;
    }

    if (lastMessage.type === "graph_update") {
      const g = lastMessage.payload.graph as GraphPayload | undefined;
      setGraph(g && typeof g === "object" && Array.isArray(g.nodes) && Array.isArray(g.edges) ? g : EMPTY_GRAPH);
      return;
    }

    if (lastMessage.type === "typing") {
      const s = sessionRef.current;
      const u = userRef.current;
      if (!s || !u) return;
      if (lastMessage.payload.user_id === u.id) return;
      const active = !!lastMessage.payload.active;
      setPeerTyping(active);
      if (active) setPeerTypingPulse((n) => n + 1);
    }
  }, []);

  const { connected, error, sendCodeUpdate, sendRunCode, sendGraphUpdate, sendTyping } = useSessionSocket(
    session?.status === "active" ? sessionId : undefined,
    token,
    onWsInbound,
  );

  const debouncedGraph = useDebouncedCallback((text: string) => {
    sendGraphUpdate(text);
  }, 350);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!token || !sessionId) return;
      setLoadError(null);
      try {
        const s = await api.getSession(token, sessionId);
        if (cancelled) return;
        if (s.status !== "active") {
          setLoadError("This session is not active yet.");
          setSession(s);
          return;
        }
        setSession(s);
        const peerIsTutor = user?.id === s.student_id;
        typingPeerLabel.current = peerIsTutor ? "Tutor" : "Student";
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof ApiError ? e.detail : "Failed to load session");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token, sessionId, user?.id]);

  useEffect(() => {
    if (!peerTyping) return;
    const t = window.setTimeout(() => setPeerTyping(false), 1200);
    return () => window.clearTimeout(t);
  }, [peerTyping, peerTypingPulse]);

  const debouncedSync = useDebouncedCallback((next: string) => {
    if (next === lastSentCode.current) return;
    lastSentCode.current = next;
    sendCodeUpdate(next);
  }, 120);

  const onRun = () => {
    setRunning(true);
    sendRunCode();
  };

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setRunning(false), 12_000);
    return () => window.clearTimeout(t);
  }, [running]);

  const [transcript, setTranscript] = useState(
    "We are reviewing Python functions, loops, and how a FastAPI websocket can broadcast state to every participant in the session.",
  );

  useEffect(() => {
    debouncedGraph(transcript);
  }, [transcript, debouncedGraph]);

  useEffect(() => {
    if (!token || !sessionId || !session || session.status !== "active") return;
    const id = window.setInterval(() => {
      void api.saveWorkspaceSnapshot(token, sessionId, { code, graph, output }).catch(() => null);
    }, 20_000);
    return () => window.clearInterval(id);
  }, [token, sessionId, session, code, graph, output]);

  const studentName = useMemo(() => session?.student_name ?? "Student", [session?.student_name]);
  const tutorName = useMemo(() => session?.tutor_name ?? "Tutor", [session?.tutor_name]);

  if (!sessionId) return null;

  if (loadError && session && session.status !== "active") {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-10">
        <div className="rounded-3xl border border-white/10 bg-slate-950/40 p-6">
          <div className="font-display text-lg font-semibold text-white">Session not joinable</div>
          <p className="mt-2 text-sm text-slate-400">{loadError}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/student">
              <Button variant="ghost">Back to student dashboard</Button>
            </Link>
            <Link to="/tutor">
              <Button variant="ghost">Back to tutor dashboard</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="py-16">
        <Spinner label={loadError ? loadError : "Preparing session room…"} />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-16">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <Link to={user?.role === "tutor" ? "/tutor" : "/student"} className="mt-1 inline-flex text-slate-300 hover:text-white">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="font-display text-xl font-semibold text-white">Live session room</div>
            <div className="mt-1 text-xs text-slate-400">
              Session <span className="font-mono text-slate-200">{session.id}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SessionTimer activatedAtIso={session.activated_at} />
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              connected ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-100" : "border-white/10 bg-white/5 text-slate-300"
            }`}
          >
            {connected ? "WebSocket live" : "Connecting…"}
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          <WifiOff className="h-4 w-4" />
          {error}
        </div>
      ) : null}

      {peerTyping ? (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-semibold text-indigo-200">
          {typingPeerLabel.current} is typing…
        </motion.div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/10 bg-slate-950/35 p-4">
          <VideoPanel studentName={studentName} tutorName={tutorName} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }} className="space-y-4">
          <LogicMirror
            code={code}
            output={output}
            onChange={(next) => setCode(next)}
            onDebouncedSync={(next) => debouncedSync(next)}
            onTyping={(active) => sendTyping(active)}
            onRun={onRun}
            running={running}
          />

          <div className="rounded-3xl border border-white/10 bg-slate-950/35 p-4">
            <div className="text-sm font-semibold text-white">Cognitive transcript (mock-friendly)</div>
            <p className="mt-1 text-xs text-slate-400">
              Capture anchors from what you say. This feeds `graph_update` for everyone in the room.
            </p>
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="mt-3 min-h-[110px] w-full resize-y rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-100 outline-none focus:ring-2 focus:ring-indigo-400/40"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  sendGraphUpdate(transcript);
                }}
              >
                Push graph update
              </Button>
            </div>
          </div>

          <KnowledgeGraph graph={graph} />
        </motion.div>
      </div>
    </div>
  );
}
