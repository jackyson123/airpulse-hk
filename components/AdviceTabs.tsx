"use client";

import { AUDIENCE_LABELS, buildAdvice } from "@/lib/advice";
import { LEVELS } from "@/lib/aqhi";
import type { AdviceAudience, AqhiLevel, HkoSnapshot, RiskTone, Station, StationReading } from "@/lib/types";
import { Card, SectionHeading } from "./ui";

const TONE: Record<RiskTone, { bg: string; border: string; accent: string; chip: string }> = {
  good: { bg: "bg-emerald-50/70", border: "border-emerald-200", accent: "text-emerald-700", chip: "bg-emerald-100 text-emerald-800" },
  fair: { bg: "bg-amber-50/70", border: "border-amber-200", accent: "text-amber-700", chip: "bg-amber-100 text-amber-800" },
  caution: { bg: "bg-orange-50/70", border: "border-orange-200", accent: "text-orange-700", chip: "bg-orange-100 text-orange-800" },
  alert: { bg: "bg-violet-50/70", border: "border-violet-200", accent: "text-violet-700", chip: "bg-violet-100 text-violet-800" },
  danger: { bg: "bg-rose-50/70", border: "border-rose-200", accent: "text-rose-800", chip: "bg-rose-100 text-rose-900" },
};

const TABS: AdviceAudience[] = ["general", "sensitive", "exercise"];

export default function AdviceTabs({
  station,
  reading,
  hko,
  audience,
  onAudienceChange,
}: {
  station: Station;
  reading: StationReading | null;
  hko: HkoSnapshot;
  audience: AdviceAudience;
  onAudienceChange: (audience: AdviceAudience) => void;
}) {
  const level: AqhiLevel = reading?.level ?? "moderate";
  const advice = buildAdvice({
    aqhi: reading?.value ?? 0,
    level,
    audience,
    hko,
  });
  const tone = TONE[advice.tone];
  const meta = LEVELS[level];

  return (
    <Card className="card-pad" id="advice">
      <SectionHeading
        eyebrow="Health advice"
        title="按你嘅身分，睇今日點安排"
        hint="結合即時 AQHI 同天文台紫外線指數；三個身分會俾唔同嘅戶外活動建議。"
        right={
          <span className="pill border border-emerald-950/10 bg-white text-emerald-950/55">
            {station.name} · AQHI {reading?.value ?? "—"} · UV {hko.uvIndex ?? "晚間"}
          </span>
        }
      />

      <div
        role="tablist"
        aria-label="選擇健康建議對象"
        className="mb-4 grid grid-cols-1 gap-1.5 sm:grid-cols-3"
      >
        {TABS.map((key) => {
          const label = AUDIENCE_LABELS[key];
          const active = audience === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`advice-tab-${key}`}
              aria-selected={active}
              aria-controls={`advice-panel-${key}`}
              data-testid={`advice-tab-${key}`}
              onClick={() => onAudienceChange(key)}
              className={`focus-ring flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                active
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-700/20"
                  : "border-emerald-950/10 bg-white text-emerald-950/70 hover:border-emerald-300"
              }`}
            >
              <span className="text-lg" aria-hidden>{label.icon}</span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold leading-tight">{label.label}</span>
                <span className={`block truncate text-[10px] ${active ? "text-emerald-50/80" : "text-emerald-950/40"}`}>
                  {label.hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`advice-panel-${audience}`}
        aria-labelledby={`advice-tab-${audience}`}
        className={`rounded-2xl border p-4 sm:p-5 ${tone.bg} ${tone.border}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`pill ${tone.chip}`}>AQHI {reading?.value ?? "—"} · {meta.labelZh}</span>
              {hko.uvIndex !== null ? (
                <span className="pill bg-white/80 text-emerald-950/60">
                  UV {hko.uvIndex} · {hko.uvIntensity ?? ""}
                </span>
              ) : (
                <span className="pill bg-white/80 text-emerald-950/50">UV 晚間無讀數</span>
              )}
              {hko.temperature !== null ? (
                <span className="pill bg-white/80 text-emerald-950/60">{hko.temperature}°C</span>
              ) : null}
            </div>
            <h3 className={`mt-2 text-xl font-bold tracking-tight sm:text-2xl ${tone.accent}`}>
              {advice.headline}
            </h3>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-emerald-950/70">{advice.summary}</p>
          </div>
          <span className="text-3xl" aria-hidden>{AUDIENCE_LABELS[audience].icon}</span>
        </div>

        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {advice.actions.map((action) => (
            <li
              key={action}
              className="flex items-start gap-2 rounded-xl bg-white/75 px-3 py-2.5 text-[12.5px] leading-relaxed text-emerald-950/80"
            >
              <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" fill="none" aria-hidden>
                <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
                <path d="m6.4 10.2 2.3 2.3 4.9-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{action}</span>
            </li>
          ))}
        </ul>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/60 bg-white/60 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-950/60">
          <span aria-hidden>☀️</span>
          <p>{advice.uvNote}</p>
        </div>
      </div>
    </Card>
  );
}
