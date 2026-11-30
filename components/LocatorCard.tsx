"use client";

import { useState } from "react";
import type { Station, StationReading } from "@/lib/types";
import { GENERAL_STATIONS, ROADSIDE_STATIONS } from "@/lib/stations";
import { formatKm } from "@/lib/geo";
import { Card, LevelBadge, SectionHeading } from "./ui";

export interface GeoState {
  status: "idle" | "locating" | "ok" | "denied" | "error";
  lat?: number;
  lon?: number;
  nearestGeneralId?: string;
  nearestRoadsideId?: string;
  generalKm?: number;
  roadsideKm?: number;
  message?: string;
}

export default function LocatorCard({
  selectedId,
  favoriteId,
  readings,
  geo,
  locating,
  onLocate,
  onSelect,
  onToggleFavorite,
}: {
  selectedId: string;
  favoriteId: string | null;
  readings: Record<string, StationReading>;
  geo: GeoState;
  locating: boolean;
  onLocate: () => void;
  onSelect: (id: string) => void;
  onToggleFavorite: () => void;
}) {
  const [showAll, setShowAll] = useState(false);

  const nearestGeneral = geo.nearestGeneralId ? {
    stationId: geo.nearestGeneralId,
    km: geo.generalKm ?? 0,
  } : null;
  const nearestRoadside = geo.nearestRoadsideId ? {
    stationId: geo.nearestRoadsideId,
    km: geo.roadsideKm ?? 0,
  } : null;

  const general = nearestGeneral
    ? GENERAL_STATIONS.find((s) => s.id === nearestGeneral.stationId) ?? null
    : null;
  const roadside = nearestRoadside
    ? ROADSIDE_STATIONS.find((s) => s.id === nearestRoadside.stationId) ?? null
    : null;

  const row = (station: Station | null, km: number | undefined, label: string) => {
    if (!station) {
      return (
        <div className="flex items-center gap-3 py-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-950/[0.04] text-emerald-950/30">•</span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-emerald-950/45">{label}</p>
            <p className="text-sm font-medium text-emerald-950/40">未定位</p>
          </div>
        </div>
      );
    }
    const reading = readings[station.id];
    const active = station.id === selectedId;
    return (
      <button
        type="button"
        onClick={() => onSelect(station.id)}
        className={`focus-ring flex w-full items-center gap-3 rounded-xl px-1.5 py-2.5 text-left transition ${
          active ? "bg-emerald-50" : "hover:bg-emerald-50/60"
        }`}
      >
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
          style={{ background: station.type === "roadside" ? "#f43f5e" : "#0d9488" }}
          aria-hidden
        >
          {station.type === "roadside" ? "路" : "一"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-emerald-950/45">{label}</p>
          <p className="truncate text-sm font-semibold text-emerald-950">
            {station.name}
            {km !== undefined ? (
              <span className="ml-1.5 text-[11px] font-normal text-emerald-950/45">
                約 {formatKm(km)}
              </span>
            ) : null}
          </p>
        </div>
        {reading ? <LevelBadge level={reading.level} size="sm" /> : null}
        <span
          className="num grid h-8 min-w-8 place-items-center rounded-lg px-1.5 text-sm font-bold text-white"
          style={{ background: reading ? "#0f766e" : "#cbd5e1" }}
        >
          {reading?.value ?? "—"}
        </span>
      </button>
    );
  };

  return (
    <Card className="card-pad flex h-full flex-col">
      <SectionHeading
        eyebrow="Your location"
        title="你嘅位置・最近監測站"
        hint="用 GPS 自動配對最近嘅一般站同路邊站，唔使逐個搵。"
      />

      <button
        type="button"
        onClick={onLocate}
        disabled={locating}
        className="focus-ring group flex w-full items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-left text-white shadow-lg shadow-emerald-700/20 transition hover:from-emerald-500 hover:to-teal-500 disabled:cursor-wait disabled:opacity-70"
      >
        <span className="flex items-center gap-2.5">
          <svg viewBox="0 0 24 24" className={`h-5 w-5 ${locating ? "animate-spin" : ""}`} fill="none" aria-hidden>
            {locating ? (
              <path d="M12 3a9 9 0 1 0 9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <>
                <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
          </svg>
          <span>
            <span className="block text-sm font-semibold">
              {locating ? "正在定位…" : geo.status === "ok" ? "重新定位" : "自動配對最近監測站"}
            </span>
            <span className="block text-[11px] text-emerald-50/75">
              {geo.status === "ok"
                ? "已按你嘅位置配對，唔會上傳座標"
                : "只喺你部手機計距離，唔會儲存位置"}
            </span>
          </span>
        </span>
        <span aria-hidden className="text-lg transition group-hover:translate-x-0.5">›</span>
      </button>

      {geo.status === "denied" || geo.status === "error" ? (
        <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
          {geo.message ?? "攞唔到位置，可以喺下面直接揀監測站。"}
        </p>
      ) : null}

      <div className="mt-2 divide-y divide-emerald-950/[0.06]">
        {row(general, nearestGeneral?.km, "最近一般監測站")}
        {row(roadside, nearestRoadside?.km, "最近路邊監測站")}
      </div>

      <div className="mt-auto border-t border-emerald-950/[0.06] pt-3">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="station-select" className="text-[11px] font-semibold text-emerald-950/55">
            常去監測站
          </label>
          <button
            type="button"
            onClick={onToggleFavorite}
            disabled={!selectedId}
            className="focus-ring text-[11px] font-medium text-emerald-700 hover:underline disabled:opacity-40"
          >
            {favoriteId === selectedId ? "★ 已記住" : "☆ 記住呢個站"}
          </button>
        </div>
        <select
          id="station-select"
          value={selectedId}
          onChange={(e) => onSelect(e.target.value)}
          className="focus-ring w-full rounded-xl border border-emerald-950/10 bg-white px-3 py-2.5 text-sm font-medium text-emerald-950 shadow-sm"
          aria-label="選擇空氣質素監測站"
        >
          <optgroup label="一般監測站（15）">
            {GENERAL_STATIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {readings[s.id]?.value ?? "—"}
              </option>
            ))}
          </optgroup>
          <optgroup label="路邊監測站（3）">
            {ROADSIDE_STATIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {readings[s.id]?.value ?? "—"}
              </option>
            ))}
          </optgroup>
        </select>
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="focus-ring mt-2 text-[11px] font-medium text-emerald-700/80 hover:text-emerald-800"
          aria-expanded={showAll}
        >
          {showAll ? "收起 18 區快速揀選" : "18 區快速揀選 →"}
        </button>
        {showAll ? (
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[...GENERAL_STATIONS, ...ROADSIDE_STATIONS].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelect(s.id)}
                className={`focus-ring truncate rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                  s.id === selectedId
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-emerald-950/10 bg-white text-emerald-950/70 hover:border-emerald-300"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        ) : null}
        <p className="mt-2 text-[10px] leading-relaxed text-emerald-950/35">
          常用站只會記住喺呢部裝置（localStorage），換機或清除瀏覽資料就會重設。
        </p>
      </div>
    </Card>
  );
}
