import { getStationByName } from "./stations";
import type { AqhiLevel, LevelMeta } from "./types";

export const AQHI_SOURCE_URL =
  "https://www.aqhi.gov.hk/epd/ddata/html/out/aqhi_ind_rss_ChT.xml";
export const AQHI_HISTORY_SOURCE_URL =
  "https://www.aqhi.gov.hk/epd/ddata/html/out/24aqhi_ChT.xml";

/**
 * EPD official 5-band colour scale.
 * 低 1–3, 中 4–6, 高 7, 甚高 8–10, 嚴重 10+.
 */
export const LEVELS: Record<AqhiLevel, LevelMeta> = {
  low: {
    key: "low",
    labelZh: "低",
    labelEn: "Low",
    shortZh: "空氣清新",
    color: "#10b981",
    soft: "#ecfdf5",
    border: "#a7f3d0",
    text: "#047857",
    gradient: "from-emerald-400 to-teal-500",
  },
  moderate: {
    key: "moderate",
    labelZh: "中",
    labelEn: "Moderate",
    shortZh: "尚可接受",
    color: "#f59e0b",
    soft: "#fffbeb",
    border: "#fde68a",
    text: "#b45309",
    gradient: "from-amber-400 to-orange-500",
  },
  high: {
    key: "high",
    labelZh: "高",
    labelEn: "High",
    shortZh: "污染偏高",
    color: "#ef4444",
    soft: "#fef2f2",
    border: "#fecaca",
    text: "#b91c1c",
    gradient: "from-red-400 to-rose-500",
  },
  veryHigh: {
    key: "veryHigh",
    labelZh: "甚高",
    labelEn: "Very High",
    shortZh: "污染甚高",
    color: "#8b5cf6",
    soft: "#f5f3ff",
    border: "#ddd6fe",
    text: "#6d28d9",
    gradient: "from-violet-400 to-purple-600",
  },
  serious: {
    key: "serious",
    labelZh: "嚴重",
    labelEn: "Serious",
    shortZh: "污染嚴重",
    color: "#9f1239",
    soft: "#fff1f2",
    border: "#fecdd3",
    text: "#881337",
    gradient: "from-rose-600 to-red-900",
  },
};

export const LEVEL_ORDER: AqhiLevel[] = ["low", "moderate", "high", "veryHigh", "serious"];

/** Classify an AQHI value. A reading flagged "10+" is 嚴重 even at value 10. */
export function classifyAqhi(value: number, plus = false): AqhiLevel {
  if (plus || value >= 11) return "serious";
  if (value >= 8) return "veryHigh";
  if (value >= 7) return "high";
  if (value >= 4) return "moderate";
  return "low";
}

export function levelOf(value: number): LevelMeta {
  return LEVELS[classifyAqhi(value)];
}

export interface RawCurrentReading {
  name: string;
  type: "general" | "roadside";
  value: number;
  plus: boolean;
  levelZh: string;
  updatedAt: string | null;
}

export interface ParsedCurrent {
  publishedAt: string | null;
  items: RawCurrentReading[];
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function stripCdata(text: string): string {
  const cdata = text.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
  if (cdata) return cdata[1];
  return text.replace(/<[^>]+>/g, "");
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decodeEntities(stripCdata(m[1])).trim() : null;
}

function toIso(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Parse the EPD "current AQHI by station" RSS feed. */
export function parseAqhiCurrent(xml: string): ParsedCurrent {
  const channelPublished = xml.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
  const publishedAt = toIso(channelPublished ? channelPublished[1].trim() : null);

  const items: RawCurrentReading[] = [];
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];

  for (const block of blocks) {
    const title = tag(block, "title");
    const description = tag(block, "description");
    if (!title || !description) continue;

    const m = description.match(
      /^(.*?)\s*[-–]\s*(一般監測站|路邊監測站)\s*[:：]\s*(\d{1,2})(\+)?\s*(低|中|高|甚高|嚴重)/,
    );
    if (!m) continue;

    const name = (m[1] || title).trim();
    if (!getStationByName(name)) continue;

    items.push({
      name,
      type: m[2] === "路邊監測站" ? "roadside" : "general",
      value: Number(m[3]),
      plus: m[4] === "+",
      levelZh: m[5],
      updatedAt: publishedAt,
    });
  }

  return { publishedAt, items };
}

/** Parse the EPD 24-hour AQHI history XML into per-station readings keyed by station name. */
export function parseAqhiHistory(xml: string): Record<string, { time: string; aqhi: number }[]> {
  const result: Record<string, { time: string; aqhi: number }[]> = {};
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];

  for (const block of blocks) {
    const station = tag(block, "StationName");
    const rawTime = tag(block, "DateTime");
    const rawAqhi = tag(block, "aqhi");
    if (!station || !rawTime || rawAqhi === null) continue;

    const time = toIso(rawTime);
    const aqhi = Number(rawAqhi.replace("+", ""));
    if (!time || !Number.isFinite(aqhi)) continue;

    if (!getStationByName(station)) continue;
    (result[station] ??= []).push({ time, aqhi });
  }

  for (const key of Object.keys(result)) {
    result[key].sort((a, b) => a.time.localeCompare(b.time));
  }

  return result;
}
