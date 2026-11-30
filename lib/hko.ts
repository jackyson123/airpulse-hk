import type { HkoSnapshot } from "./types";

export const HKO_RHRREAD_URL =
  "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc";

const EMPTY: HkoSnapshot = {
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

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function iso(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** UV intensity label for a numeric index (HKO scale). */
export function uvIntensityFor(index: number): string {
  if (index >= 11) return "極高";
  if (index >= 8) return "甚高";
  if (index >= 6) return "高";
  if (index >= 3) return "中";
  return "低";
}

/** Parse the HKO real-time weather report (rhrread, Traditional Chinese). */
export function parseHkoRhrread(raw: unknown): HkoSnapshot {
  if (!raw || typeof raw !== "object") return { ...EMPTY };
  const data = raw as Record<string, unknown>;

  const uvRaw = num(data.uvindex);
  const uvIndex = uvRaw !== null && uvRaw >= 0 ? uvRaw : null;
  let uvIntensity: string | null = null;
  if (typeof data.uvintensity === "string" && data.uvintensity.trim()) {
    uvIntensity = data.uvintensity.trim();
  } else if (uvIndex !== null) {
    uvIntensity = uvIntensityFor(uvIndex);
  }

  const tempBlock = data.temperature as { data?: Array<Record<string, unknown>> } | undefined;
  const tempRows = Array.isArray(tempBlock?.data) ? tempBlock!.data : [];
  const temps = tempRows
    .map((row) => num(row.value))
    .filter((v): v is number => v !== null);
  const hqTempRow = tempRows.find((row) => row.place === "香港天文台");
  const temperature = hqTempRow ? num(hqTempRow.value) : temps.length ? temps[0] : null;

  const humidityBlock = data.humidity as { data?: Array<Record<string, unknown>> } | undefined;
  const humidityRows = Array.isArray(humidityBlock?.data) ? humidityBlock!.data : [];
  const humidity =
    num(humidityRows.find((row) => row.place === "香港天文台")?.value) ??
    num(humidityRows[0]?.value);

  const rainfallBlock = data.rainfall as { data?: Array<Record<string, unknown>> } | undefined;
  const rainfallRows = Array.isArray(rainfallBlock?.data) ? rainfallBlock!.data : [];
  const rainMain = rainfallRows.find((row) => row.main === "TRUE" || row.main === true);
  const rainfallMain = rainMain ? String(num(rainMain.max) ?? "") : null;

  const warningMessage =
    typeof data.warningMessage === "string" ? data.warningMessage.trim() : "";

  return {
    status: "ok",
    updateTime: iso(data.updateTime),
    uvIndex,
    uvIntensity,
    temperature,
    temperatureMin: temps.length ? Math.min(...temps) : null,
    temperatureMax: temps.length ? Math.max(...temps) : null,
    humidity,
    rainfallMain: rainfallMain === "" ? null : rainfallMain,
    warningMessage,
  };
}
