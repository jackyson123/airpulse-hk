import {
  AQHI_HISTORY_SOURCE_URL,
  AQHI_SOURCE_URL,
  classifyAqhi,
  parseAqhiCurrent,
  parseAqhiHistory,
} from "./aqhi";
import { HKO_RHRREAD_URL, parseHkoRhrread } from "./hko";
import { getStationByName } from "./stations";
import type {
  AirPulsePayload,
  HistoryPoint,
  HkoSnapshot,
  SourceState,
  StationHistory,
  StationReading,
} from "./types";

const TIMEOUT_MS = 9000;

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

async function fetchText(fetcher: FetchLike, url: string): Promise<string> {
  const res = await fetcher(url, {
    cache: "no-store",
    headers: {
      accept: "application/xml,text/xml,application/json,*/*",
      "user-agent": "AirPulseHK/1.0 (+https://airpulse-hk.vercel.app)",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function errorState(message: string, now: string): SourceState {
  return { status: "error", fetchedAt: now, message };
}

const EMPTY_HKO: HkoSnapshot = {
  status: "error",
  updateTime: null,
  uvIndex: null,
  uvIntensity: null,
  temperature: null,
  temperatureMin: null,
  temperatureMax: null,
  humidity: null,
  rainfallMain: null,
  warningMessage: "",
};

/**
 * Fetch and assemble the live dashboard payload.
 * Each source fails independently: a broken feed degrades that panel
 * instead of taking down the whole page.
 */
export async function buildAirPulseData(fetcher: FetchLike = fetch): Promise<AirPulsePayload> {
  const now = new Date().toISOString();

  const [currentRes, historyRes, hkoRes] = await Promise.allSettled([
    fetchText(fetcher, AQHI_SOURCE_URL),
    fetchText(fetcher, AQHI_HISTORY_SOURCE_URL),
    fetchText(fetcher, HKO_RHRREAD_URL),
  ]);

  // --- current AQHI ---
  let readings: StationReading[] = [];
  let publishedAt: string | null = null;
  let aqhiState: SourceState = errorState("未能連線環保署空氣質素健康指數資料", now);

  if (currentRes.status === "fulfilled") {
    try {
      const parsed = parseAqhiCurrent(currentRes.value);
      publishedAt = parsed.publishedAt;
      const seen = new Set<string>();
      readings = parsed.items.flatMap((item) => {
        const station = getStationByName(item.name);
        if (!station || seen.has(station.id)) return [];
        seen.add(station.id);
        return [
          {
            stationId: station.id,
            value: item.value,
            plus: item.plus,
            level: classifyAqhi(item.value, item.plus),
            updatedAt: item.updatedAt,
          },
        ];
      });
      aqhiState =
        readings.length > 0
          ? { status: "ok", fetchedAt: now }
          : errorState("空氣質素資料格式未能辨識", now);
    } catch {
      aqhiState = errorState("空氣質素資料解析失敗", now);
    }
  }

  // --- 24h history ---
  let history: StationHistory = {};
  let historyState: SourceState = errorState("未能連線 24 小時空氣質素資料", now);
  if (historyRes.status === "fulfilled") {
    try {
      const parsed = parseAqhiHistory(historyRes.value);
      const mapped: StationHistory = {};
      for (const [name, points] of Object.entries(parsed)) {
        const station = getStationByName(name);
        if (!station) continue;
        mapped[station.id] = points
          .map<HistoryPoint>((p) => ({ time: p.time, aqhi: p.aqhi }))
          .sort((a, b) => a.time.localeCompare(b.time));
      }
      history = mapped;
      historyState =
        Object.keys(mapped).length > 0
          ? { status: "ok", fetchedAt: now }
          : errorState("24 小時資料格式未能辨識", now);
    } catch {
      historyState = errorState("24 小時資料解析失敗", now);
    }
  }

  // --- HKO weather / UV ---
  let hko: HkoSnapshot = { ...EMPTY_HKO };
  let hkoState: SourceState = errorState("未能連線天文台實時天氣資料", now);
  if (hkoRes.status === "fulfilled") {
    try {
      const raw = JSON.parse(hkoRes.value) as unknown;
      hko = parseHkoRhrread(raw);
      hkoState =
        hko.status === "ok"
          ? { status: "ok", fetchedAt: now }
          : errorState("天文台資料格式未能辨識", now);
    } catch {
      hkoState = errorState("天文台資料解析失敗", now);
    }
  }

  return {
    ok: readings.length > 0,
    generatedAt: now,
    publishedAt,
    readings,
    history,
    hko,
    sources: { aqhi: aqhiState, history: historyState, hko: hkoState },
    stale: false,
  };
}

/** Module-level last-good cache: helps a warm serverless instance survive an upstream blip. */
let lastGood: AirPulsePayload | null = null;

export async function getAirPulseData(): Promise<AirPulsePayload> {
  const fresh = await buildAirPulseData();
  if (fresh.ok) {
    lastGood = fresh;
    return fresh;
  }
  if (lastGood) {
    return {
      ...lastGood,
      ok: false,
      stale: true,
      generatedAt: new Date().toISOString(),
      sources: fresh.sources,
    };
  }
  return fresh;
}

/** Reset the fallback cache (tests only). */
export function __resetLastGood(): void {
  lastGood = null;
}
