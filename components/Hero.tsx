import { LEVELS } from "@/lib/aqhi";
import { formatHktTime } from "@/lib/format";
import type { AdviceResult, AqhiLevel, HkoSnapshot, Station, StationReading } from "@/lib/types";

function Gauge({ value, level }: { value: number | null; level: AqhiLevel }) {
  const meta = LEVELS[level];
  const r = 62;
  const c = 2 * Math.PI * r;
  const frac = value === null ? 0 : Math.min(11, Math.max(0.4, value)) / 11;

  return (
    <div className="relative grid h-[132px] w-[132px] shrink-0 place-items-center sm:h-[184px] sm:w-[184px]">
      <svg viewBox="0 0 160 160" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <circle cx="80" cy="80" r={r} fill="none" stroke="#e9f2ee" strokeWidth="13" />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke={meta.color}
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`}
          style={{ transition: "stroke-dasharray 600ms ease, stroke 400ms ease" }}
        />
      </svg>
      <div className="relative flex flex-col items-center">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-950/45 sm:text-[11px]">
          AQHI
        </span>
        <span className="num text-5xl font-black leading-none tracking-tighter sm:text-7xl" style={{ color: meta.text }}>
          {value ?? "—"}
        </span>
        <span
          className="mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white sm:px-2.5 sm:text-xs"
          style={{ background: meta.color }}
        >
          {meta.labelZh}
          <span className="hidden sm:inline"> · {meta.labelEn}</span>
        </span>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-emerald-950/[0.06] bg-white/70 px-3 py-2.5">
      <p className="text-[11px] font-medium text-emerald-950/50">{label}</p>
      <p className="num mt-0.5 text-base font-bold text-emerald-950" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
      {sub ? <p className="mt-0.5 text-[10px] leading-tight text-emerald-950/45 sm:text-[11px]">{sub}</p> : null}
    </div>
  );
}

export default function Hero({
  station,
  reading,
  advice,
  hko,
  isFavorite,
  onToggleFavorite,
  stale,
  nearestLabel,
  snapshot,
}: {
  station: Station;
  reading: StationReading | null;
  advice: AdviceResult;
  hko: HkoSnapshot;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  stale: boolean;
  nearestLabel: string | null;
  snapshot: {
    worstName: string;
    worstValue: number;
    worstLevel: AqhiLevel;
    bestName: string;
    bestValue: number;
    roadsideAvg: number | null;
  } | null;
}) {
  const level = reading?.level ?? "low";
  const meta = LEVELS[level];

  return (
    <section
      id="live"
      className="card relative h-full overflow-hidden border-emerald-950/[0.08] bg-white/90"
      aria-labelledby="hero-station"
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-[0.13] blur-2xl"
        style={{ background: meta.color }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full opacity-[0.08] blur-2xl"
        style={{ background: "#34d3a6" }}
        aria-hidden
      />

      <div className="relative flex h-full flex-col p-5 sm:p-6 lg:p-7">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="hero-station" className="text-xl font-bold tracking-tight text-emerald-950 sm:text-2xl">
                {station.name}
              </h2>
              <span className="pill border border-emerald-950/10 bg-white text-emerald-950/60">
                {station.type === "roadside" ? "路邊監測站" : "一般監測站"}
              </span>
              {nearestLabel ? (
                <span className="pill bg-emerald-600/10 text-emerald-700">{nearestLabel}</span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-emerald-950/50">
              {station.nameEn} · {station.area}
              {stale ? " · 顯示最近一次成功讀數" : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? "取消常用監測站" : "設為常用監測站"}
            className={`focus-ring grid h-9 w-9 place-items-center rounded-full border transition ${
              isFavorite
                ? "border-amber-300 bg-amber-50 text-amber-500"
                : "border-emerald-950/10 bg-white text-emerald-950/35 hover:text-amber-400"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill={isFavorite ? "currentColor" : "none"} aria-hidden>
              <path
                d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.7l5.8-.8L12 3.6Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="mt-4 flex flex-row items-center gap-4 sm:gap-7">
          <Gauge value={reading?.value ?? null} level={level} />

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-950/40">
              現時空氣質素健康指數
            </p>
            <h3 className="mt-1 text-xl font-bold leading-tight tracking-tight text-emerald-950 sm:text-[28px]">
              {reading ? meta.shortZh : "暫無讀數"}
            </h3>
            <p className="mt-1.5 max-w-lg text-[12.5px] leading-relaxed text-emerald-950/65 sm:text-sm">
              {advice.summary}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat
                label="紫外線"
                value={
                  hko.uvIndex === null ? "晚間" : `${hko.uvIndex} ${hko.uvIntensity ?? ""}`.trim()
                }
                sub="天文台"
                accent={hko.uvIndex !== null && hko.uvIndex >= 8 ? "#b45309" : undefined}
              />
              <Stat
                label="氣溫"
                value={hko.temperature === null ? "—" : `${hko.temperature}°C`}
                sub={
                  hko.temperatureMin !== null && hko.temperatureMax !== null
                    ? `${hko.temperatureMin}–${hko.temperatureMax}°C`
                    : "天文台"
                }
              />
              <Stat
                label="濕度"
                value={hko.humidity === null ? "—" : `${hko.humidity}%`}
              />
              <Stat
                label="站點更新"
                value={formatHktTime(reading?.updatedAt ?? null)}
                sub={reading?.plus ? "指數 10+" : "環保署"}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-emerald-950/[0.05] bg-emerald-50/60 px-3.5 py-2.5">
          <p className="flex w-full items-center gap-1.5 text-[13px] font-semibold text-emerald-900 sm:w-auto">
            <span aria-hidden>💡</span>
            {advice.headline}
          </p>
          <p className="min-w-0 basis-full text-xs leading-relaxed text-emerald-950/60 sm:flex-1 sm:basis-auto">
            {advice.actions[0]}
          </p>
          <a
            href="#advice"
            className="focus-ring ml-auto shrink-0 text-xs font-semibold text-emerald-700 underline-offset-2 hover:underline"
          >
            睇健康建議 →
          </a>
        </div>

        {snapshot ? (
          <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-emerald-950/[0.06] pt-3 text-[11px] text-emerald-950/55">
            <p className="font-semibold uppercase tracking-[0.14em] text-emerald-950/35">全港快照</p>
            <span>
              最高{" "}
              <b className="font-semibold" style={{ color: LEVELS[snapshot.worstLevel].color }}>
                {snapshot.worstName} {snapshot.worstValue}
              </b>
            </span>
            <span>
              最低 <b className="font-semibold text-emerald-800">{snapshot.bestName} {snapshot.bestValue}</b>
            </span>
            <span>
              路邊平均 <b className="font-semibold text-rose-700">{snapshot.roadsideAvg ?? "—"}</b>
            </span>
            <a href="#ranking" className="ml-auto font-semibold text-emerald-700 underline-offset-2 hover:underline">
              睇排名 →
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}
