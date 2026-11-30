import type { Station, StationType } from "./types";

export interface LatLon {
  lat: number;
  lon: number;
}

const EARTH_RADIUS_KM = 6371.0088;

/** Great-circle distance in kilometres between two WGS84 points. */
export function haversineKm(a: LatLon, b: LatLon): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface NearestResult {
  station: Station;
  distanceKm: number;
}

/** Nearest station of an optional type. */
export function nearestStation(
  origin: LatLon,
  stations: Station[],
  type?: StationType,
): NearestResult | null {
  const pool = type ? stations.filter((s) => s.type === type) : stations;
  let best: NearestResult | null = null;
  for (const station of pool) {
    const distanceKm = haversineKm(origin, { lat: station.lat, lon: station.lon });
    if (!best || distanceKm < best.distanceKm) best = { station, distanceKm };
  }
  return best;
}

/** Nearest general and roadside station pair for a location. */
export function nearestPair(
  origin: LatLon,
  stations: Station[],
): { general: NearestResult | null; roadside: NearestResult | null } {
  return {
    general: nearestStation(origin, stations, "general"),
    roadside: nearestStation(origin, stations, "roadside"),
  };
}

export function formatKm(km: number): string {
  if (!Number.isFinite(km)) return "—";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}
