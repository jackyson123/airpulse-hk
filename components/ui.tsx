import { LEVELS } from "@/lib/aqhi";
import type { AqhiLevel, StationType } from "@/lib/types";

export function Card({
  className = "",
  children,
  id,
}: {
  className?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className={`card ${className}`}>
      {children}
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  hint,
  right,
}: {
  eyebrow?: string;
  title: string;
  hint?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700/70">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="section-title">{title}</h2>
        {hint ? <p className="section-hint mt-1 max-w-xl">{hint}</p> : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function LevelBadge({ level, size = "md" }: { level: AqhiLevel; size?: "sm" | "md" }) {
  const meta = LEVELS[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
      }`}
      style={{ background: meta.soft, borderColor: meta.border, color: meta.text }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} aria-hidden />
      {meta.labelZh}
    </span>
  );
}

export function TypeBadge({ type }: { type: StationType }) {
  return type === "roadside" ? (
    <span className="pill border border-rose-200 bg-rose-50 text-rose-700">路邊</span>
  ) : (
    <span className="pill border border-emerald-200 bg-emerald-50 text-emerald-700">一般</span>
  );
}

export function AqhiChip({ value, level }: { value: number | null; level?: AqhiLevel }) {
  const meta = level ? LEVELS[level] : null;
  return (
    <span
      className="num inline-flex min-w-[2.25rem] items-center justify-center rounded-xl px-2 py-1 text-sm font-bold text-white shadow-sm"
      style={{ background: meta?.color ?? "#94a3b8" }}
    >
      {value ?? "—"}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-emerald-950/[0.06] ${className}`} />;
}
