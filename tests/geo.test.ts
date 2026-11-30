import { describe, expect, it } from "vitest";
import { formatKm, haversineKm, nearestPair, nearestStation } from "@/lib/geo";
import { GENERAL_STATIONS, ROADSIDE_STATIONS, STATIONS } from "@/lib/stations";
import type { Station } from "@/lib/types";

const central = { lat: 22.2819, lon: 114.1582 };
const tst = { lat: 22.2976, lon: 114.1722 };

describe("haversineKm", () => {
  it("returns zero for the same point", () => {
    expect(haversineKm(central, central)).toBe(0);
  });

  it("measures Central to Tsim Sha Tsui at about 2.3 km", () => {
    const km = haversineKm(central, tst);
    expect(km).toBeGreaterThan(2.0);
    expect(km).toBeLessThan(2.6);
  });

  it("is symmetric", () => {
    expect(haversineKm(central, tst)).toBeCloseTo(haversineKm(tst, central), 10);
  });
});

describe("nearestStation", () => {
  it("matches Central to the 中西區 general station", () => {
    const result = nearestStation(central, GENERAL_STATIONS, "general")!;
    expect(result.station.id).toBe("central-western");
    expect(result.distanceKm).toBeLessThan(2);
  });

  it("matches Central to the 中環 roadside station", () => {
    const result = nearestStation(central, ROADSIDE_STATIONS, "roadside")!;
    expect(result.station.id).toBe("central");
  });

  it.each([
    [{ lat: 22.3075, lon: 114.2595 }, "tseung-kwan-o"],
    [{ lat: 22.2885, lon: 113.943 }, "tung-chung"],
    [{ lat: 22.3825, lon: 114.188 }, "sha-tin"],
    [{ lat: 22.4715, lon: 114.3625 }, "tap-mun"],
    [{ lat: 22.3715, lon: 114.1145 }, "tsuen-wan"],
    [{ lat: 22.5015, lon: 114.1285 }, "north"],
    [{ lat: 22.4445, lon: 114.0225 }, "yuen-long"],
  ])("matches %o to %s", (origin, id) => {
    expect(nearestStation(origin, GENERAL_STATIONS, "general")!.station.id).toBe(id);
  });

  it("matches Sha Tin to the 旺角 roadside station", () => {
    const result = nearestStation({ lat: 22.3825, lon: 114.188 }, ROADSIDE_STATIONS, "roadside")!;
    expect(result.station.id).toBe("mong-kok");
  });

  it("can search every station regardless of type", () => {
    const result = nearestStation(central, STATIONS)!;
    expect(result.distanceKm).toBeLessThan(2);
    expect(["general", "roadside"]).toContain(result.station.type);
  });

  it("returns null for an empty pool", () => {
    expect(nearestStation(central, [] as Station[], "general")).toBeNull();
  });
});

describe("nearestPair", () => {
  it("returns one general and one roadside station", () => {
    const pair = nearestPair({ lat: 22.319, lon: 114.1695 }, STATIONS);
    expect(pair.general?.station.type).toBe("general");
    expect(pair.roadside?.station.type).toBe("roadside");
    expect(pair.roadside?.station.id).toBe("mong-kok");
    expect(pair.general?.station.id).toBe("sham-shui-po");
  });
});

describe("formatKm", () => {
  it("formats metres and kilometres for humans", () => {
    expect(formatKm(0.35)).toBe("350 m");
    expect(formatKm(1.24)).toBe("1.2 km");
    expect(formatKm(9.94)).toBe("9.9 km");
    expect(formatKm(12.4)).toBe("12 km");
    expect(formatKm(Number.NaN)).toBe("—");
  });
});

describe("station catalogue", () => {
  it("contains exactly the 18 EPD stations", () => {
    expect(STATIONS).toHaveLength(18);
    expect(GENERAL_STATIONS).toHaveLength(15);
    expect(ROADSIDE_STATIONS).toHaveLength(3);
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(18);
    expect(new Set(STATIONS.map((s) => s.name)).size).toBe(18);
  });

  it("keeps every station inside Hong Kong's bounding box", () => {
    for (const s of STATIONS) {
      expect(s.lat).toBeGreaterThan(22.1);
      expect(s.lat).toBeLessThan(22.6);
      expect(s.lon).toBeGreaterThan(113.8);
      expect(s.lon).toBeLessThan(114.5);
    }
  });
});
