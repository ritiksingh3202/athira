import { motion } from "framer-motion";
import { Mic, MicOff, Video, VideoOff } from "lucide-react";

type Props = {
  studentName: string;
  tutorName: string;
  mockMuted?: boolean;
};

export function VideoPanel({ studentName, tutorName, mockMuted = true }: Props) {
  return (
    <div className="flex h-full min-h-[320px] flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-display text-sm font-semibold text-white">Live session</div>
          <div className="text-xs text-slate-400">WebRTC placeholder — polished mock for MVP</div>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_0_6px_rgba(52,211,153,0.12)]" />
          Connected
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
        <ParticipantTile
          title="Student"
          name={studentName}
          accent="from-indigo-500/25 to-fuchsia-500/10"
          micOn={!mockMuted}
          camOn
        />
        <ParticipantTile
          title="Tutor"
          name={tutorName}
          accent="from-cyan-400/20 to-indigo-500/10"
          micOn={!mockMuted}
          camOn
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
        <div className="font-semibold text-slate-200">What ships next</div>
        <p className="mt-2 leading-relaxed text-slate-400">
          Swap this panel for a real signaling server (STUN/TURN) and peer connections. The workspace on the right is the
          championship differentiator: synchronized code, shared execution, and a live cognitive anchor.
        </p>
      </div>
    </div>
  );
}

function ParticipantTile({
  title,
  name,
  accent,
  micOn,
  camOn,
}: {
  title: string;
  name: string;
  accent: string;
  micOn: boolean;
  camOn: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${accent} p-4 shadow-inner`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">{title}</div>
          <div className="mt-1 font-display text-base font-semibold text-white">{name}</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-2 text-slate-200">
            {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-rose-200" />}
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-2 text-slate-200">
            {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4 text-rose-200" />}
          </div>
        </div>
      </div>

      <div className="mt-6 flex aspect-video items-center justify-center rounded-2xl border border-white/10 bg-slate-950/55">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-lg font-semibold text-white">
            {name
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="mt-3 text-xs text-slate-400">Camera preview</div>
        </div>
      </div>
    </motion.div>
  );
}
