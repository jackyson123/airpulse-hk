"use client";

import { useMemo, useState } from "react";
import { LEVELS } from "@/lib/aqhi";
import { STATIONS } from "@/lib/stations";
import type { StationReading } from "@/lib/types";
import { Card, LevelBadge, SectionHeading } from "./ui";

type Filter = "all" | "general" | "roadside";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "general", label: "一般監測站" },
  { key: "roadside", label: "路邊監測站" },
];

export default function Ranking({
  readings,
  selectedId,
  onSelect,
}: {
  readings: Record<string, StationReading>;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");

  const rows = useMemo(() => {
    const pool = STATIONS.filter((s) => filter === "all" || s.type === filter);
    return [...pool].sort((a, b) => {
      const av = readings[a.id]?.value;
      const bv = readings[b.id]?.value;
      if (av === undefined && bv === undefined) return a.name.localeCompare(b.name, "zh-HK");
      if (av === undefined) return 1;
      if (bv === undefined) return -1;
      if (bv !== av) return bv - av;
      return a.name.localeCompare(b.name, "zh-HK");
    });
  }, [filter, readings]);

  const worst = rows.find((s) => readings[s.id]);
  const worstReading = worst ? readings[worst.id] : null;
  const best = [...rows].reverse().find((s) => readings[s.id]);
  const bestReading = best ? readings[best.id] : null;

  return (
    <Card className="card-pad flex h-full flex-col" id="ranking">
      <SectionHeading
        eyebrow="Station ranking"
        title="18 站即時排名"
        hint="由高至低，一眼睇邊區空氣最差。"
        right={
          <div className="flex gap-1" role="group" aria-label="排名篩選">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                data-testid={`rank-filter-${f.key}`}
                className={`focus-ring rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  filter === f.key
                    ? "bg-emerald-700 text-white"
                    : "border border-emerald-950/10 bg-white text-emerald-950/55 hover:border-emerald-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      />

      {worst && worstReading && best && bestReading ? (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-white px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-950/40">最高</p>
            <p className="truncate text-sm font-bold text-emerald-950">
              {worst.name}
              <span className="num ml-1.5" style={{ color: LEVELS[worstReading.level].color }}>
                {worstReading.value}
              </span>
            </p>
          </div>
          <div className="h-8 w-px bg-emerald-950/10" aria-hidden />
          <div className="min-w-0 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-950/40">最低</p>
            <p className="truncate text-sm font-bold text-emerald-950">
              {best.name}
              <span className="num ml-1.5" style={{ color: LEVELS[bestReading.level].color }}>
                {bestReading.value}
              </span>
            </p>
          </div>
        </div>
      ) : null}

      <ol className="scroll-slim -mr-1 max-h-[420px] space-y-1 overflow-y-auto pr-1" data-testid="ranking-list">
        {rows.map((station, index) => {
          const reading = readings[station.id];
          const meta = reading ? LEVELS[reading.level] : null;
          const pct = reading ? Math.max(3, Math.min(100, (reading.value / 11) * 100)) : 0;
          const active = station.id === selectedId;

          return (
            <li key={station.id}>
              <button
                type="button"
                onClick={() => onSelect(station.id)}
                aria-pressed={active}
                data-testid="ranking-row"
                className={`focus-ring flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition ${
                  active ? "bg-emerald-50 ring-1 ring-inset ring-emerald-200" : "hover:bg-emerald-50/70"
                }`}
              >
                <span className="num w-5 shrink-0 text-center text-[11px] font-semibold text-emerald-950/35">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[13px] font-semibold text-emerald-950">{station.name}</span>
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        station.type === "roadside" ? "bg-rose-500" : "bg-teal-500"
                      }`}
                      title={station.type === "roadside" ? "路邊監測站" : "一般監測站"}
                    />
                  </span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-emerald-950/[0.06]">
                    <span
                      className="block h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: meta?.color ?? "#cbd5e1" }}
                    />
                  </span>
                </span>
                {reading ? <LevelBadge level={reading.level} size="sm" /> : null}
                <span className="num w-6 shrink-0 text-right text-sm font-bold text-emerald-950">
                  {reading?.value ?? "—"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="mt-3 text-[10px] text-emerald-950/35">
        紅點＝路邊監測站。排名只比較即時 AQHI 整數值，同分按區名排序。
      </p>
    </Card>
  );
}
