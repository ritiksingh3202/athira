export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-slate-300">
      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-indigo-300" />
      {label ? <span>{label}</span> : null}
    </div>
  );
}
