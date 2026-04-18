import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
};

export function Button({ variant = "primary", className = "", type = "button", ...props }: Props) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950 hover:opacity-95"
      : variant === "danger"
        ? "border border-rose-500/30 bg-rose-500/10 text-rose-100 hover:bg-rose-500/15"
        : "border border-white/10 bg-white/5 text-white hover:bg-white/10";

  return <button type={type} className={`${base} ${styles} ${className}`} {...props} />;
}
