export type StationType = "general" | "roadside";

export interface Station {
  id: string;
  name: string;
  nameEn: string;
  type: StationType;
  lat: number;
  lon: number;
  /** 18-district key used by the SVG map */
  district: string;
  area: string;
}

export type AqhiLevel = "low" | "moderate" | "high" | "veryHigh" | "serious";

export interface LevelMeta {
  key: AqhiLevel;
  labelZh: string;
  labelEn: string;
  shortZh: string;
  /** EPD official 5-band colour */
  color: string;
  soft: string;
  border: string;
  text: string;
  gradient: string;
}

export interface StationReading {
  stationId: string;
  value: number;
  plus: boolean;
  level: AqhiLevel;
  updatedAt: string | null;
}

export interface HistoryPoint {
  /** ISO 8601 timestamp */
  time: string;
  aqhi: number;
}

export type StationHistory = Record<string, HistoryPoint[]>;

export type SourceState = {
  status: "ok" | "error";
  fetchedAt: string;
  message?: string;
};

export interface HkoSnapshot {
  status: "ok" | "error";
  updateTime: string | null;
  uvIndex: number | null;
  uvIntensity: string | null;
  temperature: number | null;
  temperatureMin: number | null;
  temperatureMax: number | null;
  humidity: number | null;
  rainfallMain: string | null;
  warningMessage: string;
}

export interface AirPulsePayload {
  ok: boolean;
  generatedAt: string;
  publishedAt: string | null;
  readings: StationReading[];
  history: StationHistory;
  hko: HkoSnapshot;
  sources: {
    aqhi: SourceState;
    history: SourceState;
    hko: SourceState;
  };
  stale: boolean;
}

export type AdviceAudience = "general" | "sensitive" | "exercise";

export type RiskTone = "good" | "fair" | "caution" | "alert" | "danger";

export interface AdviceResult {
  audience: AdviceAudience;
  level: AqhiLevel;
  uvIndex: number | null;
  headline: string;
  summary: string;
  actions: string[];
  uvNote: string | null;
  tone: RiskTone;
}
