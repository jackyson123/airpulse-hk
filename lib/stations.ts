import type { Station } from "./types";

/**
 * The 18 EPD AQHI monitoring stations with reference coordinates (WGS84).
 * Coordinates are the station's district reference point; used for
 * nearest-station matching and map placement, not for pollutant modelling.
 */
export const STATIONS: Station[] = [
  // 15 general stations
  { id: "central-western", name: "中西區", nameEn: "Central & Western", type: "general", lat: 22.2878, lon: 114.142, district: "Central and Western", area: "港島西" },
  { id: "southern", name: "南區", nameEn: "Southern", type: "general", lat: 22.249, lon: 114.156, district: "Southern", area: "港島南" },
  { id: "eastern", name: "東區", nameEn: "Eastern", type: "general", lat: 22.284, lon: 114.217, district: "Eastern", area: "港島東" },
  { id: "kwun-tong", name: "觀塘", nameEn: "Kwun Tong", type: "general", lat: 22.3125, lon: 114.2255, district: "Kwun Tong", area: "九龍東" },
  { id: "sham-shui-po", name: "深水埗", nameEn: "Sham Shui Po", type: "general", lat: 22.3306, lon: 114.1622, district: "Sham Shui Po", area: "九龍西" },
  { id: "kwai-chung", name: "葵涌", nameEn: "Kwai Chung", type: "general", lat: 22.3565, lon: 114.131, district: "Kwai Tsing", area: "新界南" },
  { id: "tsuen-wan", name: "荃灣", nameEn: "Tsuen Wan", type: "general", lat: 22.3715, lon: 114.1145, district: "Tsuen Wan", area: "新界西" },
  { id: "tseung-kwan-o", name: "將軍澳", nameEn: "Tseung Kwan O", type: "general", lat: 22.3075, lon: 114.2595, district: "Sai Kung", area: "新界東南" },
  { id: "yuen-long", name: "元朗", nameEn: "Yuen Long", type: "general", lat: 22.4445, lon: 114.0225, district: "Yuen Long", area: "新界西北" },
  { id: "tuen-mun", name: "屯門", nameEn: "Tuen Mun", type: "general", lat: 22.3915, lon: 113.9765, district: "Tuen Mun", area: "新界西" },
  { id: "tung-chung", name: "東涌", nameEn: "Tung Chung", type: "general", lat: 22.2885, lon: 113.943, district: "Islands", area: "大嶼山" },
  { id: "tai-po", name: "大埔", nameEn: "Tai Po", type: "general", lat: 22.4505, lon: 114.1645, district: "Tai Po", area: "新界東北" },
  { id: "sha-tin", name: "沙田", nameEn: "Sha Tin", type: "general", lat: 22.3825, lon: 114.188, district: "Sha Tin", area: "新界東" },
  { id: "north", name: "北區", nameEn: "North", type: "general", lat: 22.5015, lon: 114.1285, district: "North", area: "新界北" },
  { id: "tap-mun", name: "塔門", nameEn: "Tap Mun", type: "general", lat: 22.4715, lon: 114.3625, district: "Tai Po", area: "大埔離島" },
  // 3 roadside stations
  { id: "causeway-bay", name: "銅鑼灣", nameEn: "Causeway Bay", type: "roadside", lat: 22.2805, lon: 114.1845, district: "Wan Chai", area: "港島北" },
  { id: "central", name: "中環", nameEn: "Central", type: "roadside", lat: 22.282, lon: 114.1585, district: "Central and Western", area: "港島北" },
  { id: "mong-kok", name: "旺角", nameEn: "Mong Kok", type: "roadside", lat: 22.319, lon: 114.1695, district: "Yau Tsim Mong", area: "九龍中" },
];

export const GENERAL_STATIONS = STATIONS.filter((s) => s.type === "general");
export const ROADSIDE_STATIONS = STATIONS.filter((s) => s.type === "roadside");

export const DEFAULT_STATION_ID = "central-western";

const byId = new Map(STATIONS.map((s) => [s.id, s]));
const byName = new Map(STATIONS.map((s) => [s.name, s]));

export function getStation(id: string): Station | undefined {
  return byId.get(id);
}

export function getStationByName(name: string): Station | undefined {
  return byName.get(name.trim());
}

export function isStationId(id: string): boolean {
  return byId.has(id);
}
