"use client";

import { useEffect, useState } from "react";
import { formatHktTime, formatRelative } from "@/lib/format";

const NAV = [
  { href: "#live", label: "實況" },
  { href: "#trend", label: "24 小時" },
  { href: "#map", label: "地圖" },
  { href: "#ranking", label: "排名" },
  { href: "#advice", label: "健康建議" },
];

export default function Header({
  generatedAt,
  publishedAt,
  stale,
  refreshing,
  onRefresh,
}: {
  generatedAt: string;
  publishedAt: string | null;
  stale: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [relative, setRelative] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setRelative(formatRelative(publishedAt ?? generatedAt));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [publishedAt, generatedAt]);

  return (
    <header className="mx-auto w-full max-w-7xl px-4 pb-3 pt-5 sm:px-6 sm:pt-7 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 shadow-lg shadow-emerald-600/25">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
              <path
                d="M3 8.5h9.2a2.7 2.7 0 1 0-2.6-3.4M3 12.5h13.6a2.9 2.9 0 1 1-2.8 3.6M3 16.5h5.4"
                stroke="white"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-emerald-950 sm:text-xl">
              AirPulse HK
            </h1>
            <p className="truncate text-[11px] font-medium text-emerald-950/55 sm:text-xs">
              香港空氣・紫外線・戶外健康實況通
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`pill border ${
              stale
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-emerald-200 bg-white/80 text-emerald-800"
            }`}
            title={stale ? "上游資料暫停更新，顯示最近一次成功讀數" : "數據直接來自環保署及天文台"}
          >
            <span className="relative flex h-2 w-2" aria-hidden>
              {!stale && (
                <span className="absolute inline-flex h-full w-full animate-pulseSoft rounded-full bg-emerald-400" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  stale ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
            </span>
            {stale ? "資料延遲" : "實時數據"} · {formatHktTime(publishedAt ?? generatedAt)}
          </span>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="立即更新數據"
            className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-emerald-950/10 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 shadow-sm transition hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60"
          >
            <svg
              viewBox="0 0 24 24"
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              fill="none"
              aria-hidden
            >
              <path
                d="M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {refreshing ? "更新中" : "更新"}
          </button>
        </div>
      </div>

      <nav className="scroll-slim mt-4 flex gap-1 overflow-x-auto pb-1" aria-label="頁面導覽">
        {NAV.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="focus-ring shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-emerald-950/60 transition hover:bg-white hover:text-emerald-900 hover:shadow-sm"
          >
            {item.label}
          </a>
        ))}
        <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full bg-white/60 px-3 py-1.5 text-[11px] text-emerald-950/45 sm:flex">
          {relative ? `環保署資料 ${relative}` : "環保署官方數據"}
        </span>
      </nav>
    </header>
  );
}
