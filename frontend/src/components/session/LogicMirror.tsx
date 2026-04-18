import Editor from "@monaco-editor/react";
import { Play, TerminalSquare } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useDebouncedCallback } from "@/hooks/useDebouncedCallback";

type Props = {
  code: string;
  output: string;
  onChange: (next: string) => void;
  onDebouncedSync: (next: string) => void;
  onTyping: (active: boolean) => void;
  onRun: () => void;
  readOnly?: boolean;
  running?: boolean;
};

export function LogicMirror({ code, output, onChange, onDebouncedSync, onTyping, onRun, readOnly, running }: Props) {
  const debouncedTypingOff = useDebouncedCallback(() => {
    onTyping(false);
  }, 650);

  return (
    <div className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-950/40">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <div className="text-sm font-semibold text-white">Logic Mirror</div>
          <div className="text-xs text-slate-400">Shared Python editor • optimistic local typing + WS fan-out</div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="!py-2" onClick={onRun} disabled={!!running || !!readOnly}>
            <Play className="h-4 w-4" />
            {running ? "Running…" : "Run code"}
          </Button>
        </div>
      </div>

      <div className="min-h-[280px] flex-1">
        <Editor
          height="100%"
          defaultLanguage="python"
          theme="vs-dark"
          value={code}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            wordWrap: "on",
            scrollBeyondLastLine: false,
            readOnly: !!readOnly,
            smoothScrolling: true,
            padding: { top: 12, bottom: 12 },
          }}
          onChange={(v) => {
            const next = v ?? "";
            onChange(next);
            onTyping(true);
            debouncedTypingOff();
            onDebouncedSync(next);
          }}
        />
      </div>

      <div className="border-t border-white/10">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">
          <TerminalSquare className="h-4 w-4 text-cyan-200" />
          Shared output
        </div>
        <pre className="max-h-56 overflow-auto whitespace-pre-wrap px-4 py-3 text-xs leading-relaxed text-slate-200">
          {output || <span className="text-slate-500">Output will appear here after a run.</span>}
        </pre>
      </div>
    </div>
  );
}
