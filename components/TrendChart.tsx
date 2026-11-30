"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LEVELS } from "@/lib/aqhi";
import { formatHktHour } from "@/lib/format";
import { getStation } from "@/lib/stations";
import type { Station, StationHistory, StationReading } from "@/lib/types";
import { Card, SectionHeading } from "./ui";

export type ChartMode = "generalAvg" | "roadsideAvg" | "none";

const MODES: { key: ChartMode; label: string }[] = [
  { key: "generalAvg", label: "全港一般站平均" },
  { key: "roadsideAvg", label: "路邊站平均" },
  { key: "none", label: "唔比較" },
];

export default function TrendChart({
  station,
  reading,
  history,
  mode,
  onModeChange,
}: {
  station: Station;
  reading: StationReading | null;
  history: StationHistory;
  mode: ChartMode;
  onModeChange: (mode: ChartMode) => void;
}) {
  // Recharts measures its container in the browser; rendering it only after mount
  // keeps the server HTML and the first client render identical.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const rows = useMemo(() => {
    const base = history[station.id] ?? [];
    const buckets = new Map<string, { general: number[]; roadside: number[] }>();

    if (mode !== "none") {
      for (const [id, points] of Object.entries(history)) {
        const st = getStation(id);
        if (!st) continue;
        for (const p of points) {
          let b = buckets.get(p.time);
          if (!b) {
            b = { general: [], roadside: [] };
            buckets.set(p.time, b);
          }
          if (st.type === "general") b.general.push(p.aqhi);
          else b.roadside.push(p.aqhi);
        }
      }
    }

    return base.map((p) => {
      const bucket = buckets.get(p.time);
      const arr = mode === "generalAvg" ? bucket?.general : mode === "roadsideAvg" ? bucket?.roadside : undefined;
      const compare =
        arr && arr.length > 0
          ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10
          : undefined;
      return {
        time: p.time,
        label: formatHktHour(p.time),
        value: p.aqhi,
        compare,
      };
    });
  }, [history, station.id, mode]);

  const stats = useMemo(() => {
    if (rows.length === 0) return null;
    let max = rows[0];
    let min = rows[0];
    let sum = 0;
    for (const r of rows) {
      if (r.value > max.value) max = r;
      if (r.value < min.value) min = r;
      sum += r.value;
    }
    return {
      max,
      min,
      avg: Math.round((sum / rows.length) * 10) / 10,
    };
  }, [rows]);

  const color = reading ? LEVELS[reading.level].color : "#0d9488";
  const compareName = mode === "generalAvg" ? "全港一般站平均" : "路邊站平均";
  const peak = rows.reduce((max, row) => Math.max(max, row.value, row.compare ?? 0), 1);
  const yMax = Math.min(12, Math.max(9, Math.ceil(peak) + 3));
  const yTicks = [0, 3, 6, 9, 12].filter((tick) => tick <= yMax);

  return (
    <Card className="card-pad" id="trend">
      <SectionHeading
        eyebrow="24-hour trend"
        title={`${station.name} 24 小時走勢`}
        hint="環保署每小時讀數，香港時間。可疊加全港平均或路邊平均比較。"
        right={
          stats ? (
            <div className="flex items-center gap-3 text-right">
              <div>
                <p className="text-[10px] text-emerald-950/40">最高</p>
                <p className="num text-sm font-bold" style={{ color: LEVELS[maxLevel(stats.max.value)].color }}>
                  {stats.max.value}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-emerald-950/40">最低</p>
                <p className="num text-sm font-bold text-emerald-800">{stats.min.value}</p>
              </div>
              <div>
                <p className="text-[10px] text-emerald-950/40">平均</p>
                <p className="num text-sm font-bold text-emerald-800">{stats.avg}</p>
              </div>
            </div>
          ) : null
        }
      />

      <div
        className="mb-3 flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="比較模式"
      >
        {MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => onModeChange(m.key)}
            aria-pressed={mode === m.key}
            data-testid={`chart-mode-${m.key}`}
            className={`focus-ring rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
              mode === m.key
                ? "bg-emerald-700 text-white shadow-sm"
                : "border border-emerald-950/10 bg-white text-emerald-950/60 hover:border-emerald-300"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {!mounted ? (
        <div className="h-[300px] w-full animate-pulse rounded-2xl bg-emerald-950/[0.04]" aria-hidden />
      ) : rows.length === 0 ? (
        <div className="grid h-[300px] place-items-center rounded-2xl border border-dashed border-emerald-950/10 bg-emerald-50/30 text-center">
          <div>
            <p className="text-sm font-medium text-emerald-950/60">24 小時數據暫時未能載入</p>
            <p className="mt-1 text-xs text-emerald-950/40">其他即時資料仍然可用，稍後會自動重試。</p>
          </div>
        </div>
      ) : (
        <div className="h-[300px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 8, right: 10, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="aqhiFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#e3ece8" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                tickMargin={8}
                axisLine={false}
                tickLine={false}
                minTickGap={30}
              />
              <YAxis
                domain={[0, yMax]}
                ticks={yTicks}
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #dfeae5",
                  boxShadow: "0 12px 30px -14px rgba(15,42,34,0.35)",
                  fontSize: 12,
                  background: "rgba(255,255,255,0.97)",
                }}
                labelStyle={{ color: "#065f4c", fontWeight: 600 }}
                formatter={(value, name) => [String(value), String(name)]}
              />
              <Area
                type="monotone"
                dataKey="value"
                name={station.name}
                stroke={color}
                strokeWidth={2.6}
                fill="url(#aqhiFill)"
                dot={false}
                activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }}
                isAnimationActive={false}
              />
              {mode !== "none" ? (
                <Line
                  type="monotone"
                  dataKey="compare"
                  name={compareName}
                  stroke="#64748b"
                  strokeWidth={1.8}
                  strokeDasharray="5 5"
                  dot={false}
                  isAnimationActive={false}
                />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-emerald-950/50">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden />
          {station.name}
        </span>
        {mode !== "none" ? (
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-4 border-t-2 border-dashed border-slate-500" aria-hidden />
            {compareName}
          </span>
        ) : null}
        <span className="ml-auto">過去 24 小時 · 每小時一讀</span>
      </div>
    </Card>
  );
}

function maxLevel(value: number) {
  if (value >= 11) return "serious" as const;
  if (value >= 8) return "veryHigh" as const;
  if (value >= 7) return "high" as const;
  if (value >= 4) return "moderate" as const;
  return "low" as const;
}
