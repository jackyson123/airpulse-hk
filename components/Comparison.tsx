import { LEVELS } from "@/lib/aqhi";
import { nearestStation } from "@/lib/geo";
import { formatKm } from "@/lib/geo";
import { GENERAL_STATIONS, ROADSIDE_STATIONS } from "@/lib/stations";
import type { Station, StationReading } from "@/lib/types";
import { Card, LevelBadge, SectionHeading } from "./ui";

function MiniStation({
  station,
  reading,
  caption,
  tone,
}: {
  station: Station;
  reading: StationReading | null;
  caption: string;
  tone: "general" | "roadside";
}) {
  const meta = reading ? LEVELS[reading.level] : null;
  const pct = reading ? Math.min(100, (reading.value / 11) * 100) : 0;
  return (
    <div
      className={`rounded-2xl border p-4 ${
        tone === "roadside" ? "border-rose-200/70 bg-rose-50/50" : "border-emerald-200/70 bg-emerald-50/50"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-emerald-950/45">{caption}</p>
        <span
          className={`pill text-[10px] ${
            tone === "roadside" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {tone === "roadside" ? "路邊" : "一般"}
        </span>
      </div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-emerald-950">{station.name}</p>
          <p className="truncate text-[11px] text-emerald-950/45">{station.nameEn}</p>
        </div>
        <div className="text-right">
          <p className="num text-3xl font-black leading-none" style={{ color: meta?.color ?? "#94a3b8" }}>
            {reading?.value ?? "—"}
          </p>
          {reading ? <div className="mt-1 flex justify-end"><LevelBadge level={reading.level} size="sm" /></div> : null}
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: meta?.color ?? "#cbd5e1" }}
        />
      </div>
    </div>
  );
}

export default function Comparison({
  selectedStation,
  readings,
}: {
  selectedStation: Station;
  readings: Record<string, StationReading>;
}) {
  const baseline =
    selectedStation.type === "general"
      ? { station: selectedStation, distanceKm: 0 }
      : nearestStation(selectedStation, GENERAL_STATIONS, "general");

  const road =
    selectedStation.type === "roadside"
      ? { station: selectedStation, distanceKm: 0 }
      : nearestStation(selectedStation, ROADSIDE_STATIONS, "roadside");

  const generalReading = baseline ? readings[baseline.station.id] ?? null : null;
  const roadReading = road ? readings[road.station.id] ?? null : null;

  const diff =
    generalReading && roadReading ? roadReading.value - generalReading.value : null;
  const pct =
    diff !== null && generalReading && generalReading.value > 0
      ? Math.round((diff / generalReading.value) * 100)
      : null;

  const deltaTone =
    diff === null
      ? "text-emerald-950/40"
      : diff > 0
        ? "text-rose-600"
        : diff < 0
          ? "text-emerald-700"
          : "text-slate-500";

  const deltaLabel =
    diff === null
      ? "暫無數據"
      : diff > 0
        ? "路邊較高"
        : diff < 0
          ? "路邊較低"
          : "兩者相同";

  return (
    <Card className="card-pad">
      <SectionHeading
        eyebrow="Roadside vs general"
        title="路邊空氣 vs 一般監測站"
        hint="路邊站貼近馬路，受車輛排放影響，通常比同區一般站高。數值差距反映你行街、等車時吸入嘅污染水平。"
      />

      <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
        {baseline ? (
          <MiniStation
            station={baseline.station}
            reading={generalReading}
            caption={
              selectedStation.type === "general"
                ? "你揀嘅一般站"
                : `距 ${selectedStation.name} ${formatKm(baseline.distanceKm)} 嘅一般站`
            }
            tone="general"
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-emerald-950/10 p-4 text-sm text-emerald-950/40">
            未有一一般站數據
          </div>
        )}

        <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-4 py-3 text-center md:min-w-[112px]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-950/35">
            差距
          </p>
          <p className={`num text-3xl font-black leading-none ${deltaTone}`}>
            {diff === null ? "—" : diff > 0 ? `+${diff}` : diff}
          </p>
          <p className={`mt-1 text-[11px] font-semibold ${deltaTone}`}>{deltaLabel}</p>
          {pct !== null ? (
            <p className="mt-0.5 text-[10px] text-emerald-950/40">
              {pct > 0 ? `高 ${pct}%` : pct < 0 ? `低 ${Math.abs(pct)}%` : "打和"}
            </p>
          ) : null}
        </div>

        {road ? (
          <MiniStation
            station={road.station}
            reading={roadReading}
            caption={
              selectedStation.type === "roadside"
                ? "你揀嘅路邊站"
                : `距 ${selectedStation.name} ${formatKm(road.distanceKm)} 嘅路邊站`
            }
            tone="roadside"
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-emerald-950/10 p-4 text-sm text-emerald-950/40">
            未有一路邊站數據
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-emerald-950/[0.06] pt-3">
        <p className="text-[11px] font-semibold text-emerald-950/45">三個路邊站現況</p>
        {ROADSIDE_STATIONS.map((station) => {
          const reading = readings[station.id];
          const nearestGeneral = nearestStation(station, GENERAL_STATIONS, "general");
          const gReading = nearestGeneral ? readings[nearestGeneral.station.id] : null;
          const d = reading && gReading ? reading.value - gReading.value : null;
          return (
            <span
              key={station.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-950/[0.07] bg-white px-2.5 py-1 text-[11px] text-emerald-950/70"
              title={nearestGeneral ? `對比${nearestGeneral.station.name}` : undefined}
            >
              <span className="font-semibold text-emerald-950">{station.name}</span>
              <span className="num font-bold" style={{ color: reading ? LEVELS[reading.level].color : undefined }}>
                {reading?.value ?? "—"}
              </span>
              <span className="text-emerald-950/40">
                {d === null ? "" : d > 0 ? `(+${d})` : d < 0 ? `(${d})` : "(±0)"}
              </span>
            </span>
          );
        })}
      </div>
    </Card>
  );
}
