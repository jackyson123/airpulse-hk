"use client";

import { useMemo, useState } from "react";
import { LEVELS, LEVEL_ORDER } from "@/lib/aqhi";
import { HK_DISTRICTS, HK_MAP_VIEWBOX, projectToMap } from "@/lib/hk-map";
import { formatKm, nearestStation } from "@/lib/geo";
import { GENERAL_STATIONS, ROADSIDE_STATIONS, STATIONS } from "@/lib/stations";
import type { StationReading } from "@/lib/types";
import { Card, SectionHeading } from "./ui";

type Filter = "all" | "general" | "roadside";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "全部 18 站" },
  { key: "general", label: "一般 15" },
  { key: "roadside", label: "路邊 3" },
];

export default function StationMap({
  readings,
  selectedId,
  onSelect,
}: {
  readings: Record<string, StationReading>;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visible = useMemo(
    () => STATIONS.filter((s) => filter === "all" || s.type === filter),
    [filter],
  );

  const selected = STATIONS.find((s) => s.id === selectedId) ?? null;

  return (
    <Card className="card-pad" id="map">
      <SectionHeading
        eyebrow="Live station map"
        title="全港 18 個監測站地圖"
        hint="圓點顏色代表即時 AQHI，撳任何一點就可以切換上面嘅實況同走勢。"
        right={
          <div className="flex flex-wrap gap-1" role="group" aria-label="地圖監測站篩選">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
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

      <div className="relative overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-b from-sky-50 via-cyan-50/60 to-emerald-50/40">
        <svg
          viewBox={HK_MAP_VIEWBOX}
          className="block h-auto w-full"
          role="group"
          aria-label="香港 18 個空氣質素監測站互動地圖"
        >
          <defs>
            <linearGradient id="landFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f2fbf6" />
            </linearGradient>
            <filter id="markerShadow" x="-60%" y="-60%" width="220%" height="220%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#0f2a22" floodOpacity="0.28" />
            </filter>
          </defs>

          <text x="120" y="660" fill="#c3ddea" fontSize="17" letterSpacing="4" aria-hidden>
            南 中 國 海
          </text>
          <text x="655" y="452" fill="#c9e2ee" fontSize="12" letterSpacing="2" aria-hidden>
            維 多 利 亞 港
          </text>

          <g>
            {HK_DISTRICTS.map((district) => (
              <g key={district.name}>
                {district.paths.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    fill="url(#landFill)"
                    stroke="#bcd8cf"
                    strokeWidth="1"
                    strokeLinejoin="round"
                    className="transition-colors duration-200 hover:fill-emerald-50"
                  >
                    <title>{district.nameZh}</title>
                  </path>
                ))}
              </g>
            ))}
          </g>

          {selected ? (
            <g aria-hidden>
              {(() => {
                const { x, y } = projectToMap(selected.lat, selected.lon);
                const reading = readings[selected.id];
                return (
                  <text
                    x={x > 780 ? x - 18 : x + 18}
                    y={y - 12}
                    textAnchor={x > 780 ? "end" : "start"}
                    fontSize="19"
                    fontWeight="700"
                    fill="#065f4c"
                    stroke="#ffffff"
                    strokeWidth="4.5"
                    paintOrder="stroke"
                  >
                    {`${selected.name} ${reading?.value ?? ""}`}
                  </text>
                );
              })()}
            </g>
          ) : null}

          {visible.map((station) => {
            const { x, y } = projectToMap(station.lat, station.lon);
            const reading = readings[station.id];
            const meta = reading ? LEVELS[reading.level] : null;
            const color = meta?.color ?? "#94a3b8";
            const isSelected = station.id === selectedId;
            const isHovered = station.id === hoveredId;
            const r = station.type === "roadside" ? 8.5 : 9.5;

            return (
              <g
                key={station.id}
                data-testid="station-marker"
                data-station-id={station.id}
                role="button"
                tabIndex={0}
                aria-label={`${station.name}，AQHI ${reading?.value ?? "未有讀數"}`}
                onClick={() => onSelect(station.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(station.id);
                  }
                }}
                onMouseEnter={() => setHoveredId(station.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(station.id)}
                onBlur={() => setHoveredId(null)}
                className="cursor-pointer outline-none"
              >
                <title>{`${station.name}（${station.type === "roadside" ? "路邊" : "一般"}）AQHI ${reading?.value ?? "—"}`}</title>
                <circle cx={x} cy={y} r={22} fill="transparent" />
                {isSelected ? (
                  <circle cx={x} cy={y} r={22} fill={color} opacity={0.18} className="animate-pulseSoft" />
                ) : null}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected || isHovered ? r + 2.5 : r}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth={2.5}
                  filter="url(#markerShadow)"
                  className="transition-all duration-150"
                />
                <text
                  x={x}
                  y={y + 3.6}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="800"
                  fill="#ffffff"
                  pointerEvents="none"
                >
                  {reading?.value ?? "·"}
                </text>
                {isSelected || isHovered ? (
                  <circle
                    cx={x}
                    cy={y}
                    r={r + 7}
                    fill="none"
                    stroke={color}
                    strokeWidth="1.6"
                    strokeDasharray="3 3"
                    opacity={0.9}
                  />
                ) : null}
              </g>
            );
          })}
        </svg>

        <div className="pointer-events-none absolute left-3 top-3 rounded-xl border border-white/70 bg-white/85 px-2.5 py-1.5 text-[10px] text-emerald-950/60 shadow-sm backdrop-blur">
          {selected ? (
            <span className="font-semibold text-emerald-900">
              {selected.name} · {selected.type === "roadside" ? "路邊" : "一般"}監測站
            </span>
          ) : (
            "香港 18 區"
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {LEVEL_ORDER.map((key) => {
            const meta = LEVELS[key];
            return (
              <span key={key} className="inline-flex items-center gap-1 text-[11px] text-emerald-950/60">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.color }} aria-hidden />
                {meta.labelZh}
              </span>
            );
          })}
        </div>
        <span className="ml-auto text-[11px] text-emerald-950/40">
          大圓點 = 路邊站 · 數字 = 即時 AQHI
        </span>
      </div>

      {selected ? (
        <p className="mt-2 text-[11px] leading-relaxed text-emerald-950/40">
          最近路邊站：
          {nearestStation(selected, ROADSIDE_STATIONS, "roadside")?.station.name}（約{" "}
          {formatKm(nearestStation(selected, ROADSIDE_STATIONS, "roadside")?.distanceKm ?? 0)}）· 最近一般站：
          {nearestStation(selected, GENERAL_STATIONS, "general")?.station.name}（約{" "}
          {formatKm(nearestStation(selected, GENERAL_STATIONS, "general")?.distanceKm ?? 0)}）
        </p>
      ) : null}
    </Card>
  );
}
