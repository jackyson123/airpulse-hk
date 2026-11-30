"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildAdvice } from "@/lib/advice";
import { DEFAULT_STATION_ID, STATIONS, getStation, isStationId } from "@/lib/stations";
import { nearestPair } from "@/lib/geo";
import type { AirPulsePayload, AdviceAudience, StationReading } from "@/lib/types";
import Header from "./Header";
import Hero from "./Hero";
import LocatorCard, { type GeoState } from "./LocatorCard";
import Comparison from "./Comparison";
import TrendChart, { type ChartMode } from "./TrendChart";
import Ranking from "./Ranking";
import StationMap from "./StationMap";
import AdviceTabs from "./AdviceTabs";
import Footer from "./Footer";

const FAVORITE_KEY = "airpulse.favorite.v1";
const LAST_STATION_KEY = "airpulse.station.v1";
const REFRESH_MS = 5 * 60 * 1000;

export default function Dashboard({ initialData }: { initialData: AirPulsePayload }) {
  const [data, setData] = useState<AirPulsePayload>(initialData);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_STATION_ID);
  const [favoriteId, setFavoriteId] = useState<string | null>(null);
  const [geo, setGeo] = useState<GeoState>({ status: "idle" });
  const [locating, setLocating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [chartMode, setChartMode] = useState<ChartMode>("generalAvg");
  const [audience, setAudience] = useState<AdviceAudience>("general");

  const favoriteRef = useRef<string | null>(null);
  const autoLocated = useRef(false);

  const readings = useMemo(() => {
    const map: Record<string, StationReading> = {};
    for (const reading of data.readings) map[reading.stationId] = reading;
    return map;
  }, [data.readings]);

  const selectedStation = getStation(selectedId) ?? getStation(DEFAULT_STATION_ID)!;
  const selectedReading = readings[selectedStation.id] ?? null;

  const snapshot = useMemo(() => {
    const list = data.readings.flatMap((reading) => {
      const station = getStation(reading.stationId);
      return station ? [{ station, reading }] : [];
    });
    if (list.length === 0) return null;
    const worst = list.reduce((a, b) => (b.reading.value > a.reading.value ? b : a));
    const best = list.reduce((a, b) => (b.reading.value < a.reading.value ? b : a));
    const roadside = list.filter((x) => x.station.type === "roadside");
    return {
      worstName: worst.station.name,
      worstValue: worst.reading.value,
      worstLevel: worst.reading.level,
      bestName: best.station.name,
      bestValue: best.reading.value,
      roadsideAvg: roadside.length
        ? Math.round((roadside.reduce((sum, x) => sum + x.reading.value, 0) / roadside.length) * 10) / 10
        : null,
    };
  }, [data.readings]);

  const heroAdvice = buildAdvice({
    aqhi: selectedReading?.value ?? 0,
    level: selectedReading?.level ?? "moderate",
    audience: "general",
    hko: data.hko,
  });

  const handleLocate = useCallback((applySelection = true) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeo({ status: "error", message: "此瀏覽器唔支援定位，可以喺下面直接揀監測站。" });
      return;
    }
    setLocating(true);
    setGeo((g) => ({ ...g, status: "locating" }));
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const origin = { lat: position.coords.latitude, lon: position.coords.longitude };
        const pair = nearestPair(origin, STATIONS);
        setGeo({
          status: "ok",
          lat: origin.lat,
          lon: origin.lon,
          nearestGeneralId: pair.general?.station.id,
          nearestRoadsideId: pair.roadside?.station.id,
          generalKm: pair.general?.distanceKm,
          roadsideKm: pair.roadside?.distanceKm,
        });
        setLocating(false);
        if (applySelection && !favoriteRef.current && pair.general) {
          setSelectedId(pair.general.station.id);
        }
      },
      (error) => {
        setLocating(false);
        setGeo({
          status: error.code === error.PERMISSION_DENIED ? "denied" : "error",
          message:
            error.code === error.PERMISSION_DENIED
              ? "你未允許定位；可以喺瀏覽器設定開啟，或者直接揀監測站。"
              : "暫時攞唔到位置，請稍後再試或直接揀站。",
        });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60 * 1000 },
    );
  }, []);

  // Restore saved station / favorite, otherwise match the nearest station once.
  useEffect(() => {
    let savedStation: string | null = null;
    try {
      const savedFav = window.localStorage.getItem(FAVORITE_KEY);
      if (savedFav && isStationId(savedFav)) {
        favoriteRef.current = savedFav;
        setFavoriteId(savedFav);
        setSelectedId(savedFav);
      }
      savedStation = window.localStorage.getItem(LAST_STATION_KEY);
      if (!savedFav && savedStation && isStationId(savedStation)) {
        setSelectedId(savedStation);
      }
    } catch {
      /* private mode / storage blocked */
    }

    if (!autoLocated.current && !favoriteRef.current && !savedStation) {
      autoLocated.current = true;
      handleLocate(true);
    }
  }, [handleLocate]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LAST_STATION_KEY, selectedId);
    } catch {
      /* ignore */
    }
  }, [selectedId]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/airpulse", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as AirPulsePayload;
      if (!Array.isArray(json.readings) || json.readings.length === 0) {
        throw new Error("empty payload");
      }
      setData(json);
      setRefreshFailed(false);
    } catch {
      setRefreshFailed(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      void refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [refresh]);

  const selectStation = useCallback((id: string) => {
    if (isStationId(id)) setSelectedId(id);
  }, []);

  const toggleFavorite = useCallback(() => {
    setFavoriteId((current) => {
      const next = current === selectedId ? null : selectedId;
      favoriteRef.current = next;
      try {
        if (next) window.localStorage.setItem(FAVORITE_KEY, next);
        else window.localStorage.removeItem(FAVORITE_KEY);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [selectedId]);

  const nearestLabel =
    geo.status === "ok" && geo.nearestGeneralId === selectedStation.id
      ? "你附近"
      : favoriteId === selectedStation.id
        ? "常用站"
        : null;

  const failedSources = [
    data.sources.aqhi.status === "error" ? "即時 AQHI" : null,
    data.sources.history.status === "error" ? "24 小時走勢" : null,
    data.sources.hko.status === "error" ? "天文台天氣／紫外線" : null,
  ].filter(Boolean) as string[];

  return (
    <div className="min-h-screen">
      <Header
        generatedAt={data.generatedAt}
        publishedAt={data.publishedAt}
        stale={data.stale || data.sources.aqhi.status === "error"}
        refreshing={refreshing}
        onRefresh={() => void refresh()}
      />

      <main className="mx-auto w-full max-w-7xl px-4 pb-2 sm:px-6 lg:px-8">
        {data.hko.warningMessage ? (
          <div className="mb-3 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-[12px] text-amber-900">
            <span aria-hidden>⚠️</span>
            <p>
              <span className="font-semibold">天文台天氣警告：</span>
              {data.hko.warningMessage}
            </p>
          </div>
        ) : null}

        {failedSources.length > 0 || refreshFailed ? (
          <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-amber-200/70 bg-amber-50/70 px-4 py-2.5 text-[12px] text-amber-900">
            <span aria-hidden>📡</span>
            <p>
              {refreshFailed ? "自動更新失敗，顯示對上一次讀數。" : "部分資料暫時未能更新："}
              {failedSources.length > 0 ? <span className="font-medium">{failedSources.join("、")}</span> : null}
              {failedSources.length > 0 ? "；其他即時資料照常。" : ""}
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="ml-auto rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-amber-100"
            >
              再試
            </button>
          </div>
        ) : null}

        <div className="grid gap-3 md:grid-cols-12">
          <div className="min-w-0 md:col-span-7">
            <Hero
              station={selectedStation}
              reading={selectedReading}
              advice={heroAdvice}
              hko={data.hko}
              isFavorite={favoriteId === selectedStation.id}
              onToggleFavorite={toggleFavorite}
              stale={data.stale}
              nearestLabel={nearestLabel}
              snapshot={snapshot}
            />
          </div>
          <div className="min-w-0 md:col-span-5">
            <LocatorCard
              selectedId={selectedStation.id}
              favoriteId={favoriteId}
              readings={readings}
              geo={geo}
              locating={locating}
              onLocate={() => handleLocate(true)}
              onSelect={selectStation}
              onToggleFavorite={toggleFavorite}
            />
          </div>
        </div>

        <div className="mt-3">
          <Comparison selectedStation={selectedStation} readings={readings} />
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-12">
          <div className="min-w-0 md:col-span-8">
            <TrendChart
              station={selectedStation}
              reading={selectedReading}
              history={data.history}
              mode={chartMode}
              onModeChange={setChartMode}
            />
          </div>
          <div className="min-w-0 md:col-span-4">
            <Ranking readings={readings} selectedId={selectedStation.id} onSelect={selectStation} />
          </div>
        </div>

        <div className="mt-3">
          <StationMap readings={readings} selectedId={selectedStation.id} onSelect={selectStation} />
        </div>

        <div className="mt-3">
          <AdviceTabs
            station={selectedStation}
            reading={selectedReading}
            hko={data.hko}
            audience={audience}
            onAudienceChange={setAudience}
          />
        </div>

        <Footer publishedAt={data.publishedAt} />
      </main>
    </div>
  );
}
