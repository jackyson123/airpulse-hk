import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { __resetLastGood, buildAirPulseData, getAirPulseData } from "@/lib/airpulse";
import { AQHI_HISTORY_SOURCE_URL, AQHI_SOURCE_URL } from "@/lib/aqhi";
import { HKO_RHRREAD_URL } from "@/lib/hko";

function fixture(name: string): string {
  return fs.readFileSync(path.join(process.cwd(), "tests", "fixtures", name), "utf-8");
}

const currentXml = fixture("aqhi-now.xml");
const historyXml = fixture("aqhi-24h.xml");
const hkoJson = fixture("hko-day.json");

const okBody: Record<string, string> = {
  [AQHI_SOURCE_URL]: currentXml,
  [AQHI_HISTORY_SOURCE_URL]: historyXml,
  [HKO_RHRREAD_URL]: hkoJson,
};

function fetcher(failing: string[] = []) {
  return async (input: string | URL | Request) => {
    const url = String(input);
    if (failing.includes(url)) {
      return new Response("upstream down", { status: 503 });
    }
    return new Response(okBody[url] ?? "", { status: 200 });
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  __resetLastGood();
});

describe("buildAirPulseData", () => {
  it("assembles 18 readings, 18 histories and HKO weather", async () => {
    const data = await buildAirPulseData(fetcher());
    expect(data.ok).toBe(true);
    expect(data.readings).toHaveLength(18);
    expect(Object.keys(data.history)).toHaveLength(18);
    expect(data.history["central-western"]).toHaveLength(24);
    expect(data.hko.uvIndex).toBe(7);
    expect(data.sources.aqhi.status).toBe("ok");
    expect(data.sources.history.status).toBe("ok");
    expect(data.sources.hko.status).toBe("ok");
    expect(data.stale).toBe(false);
    expect(data.publishedAt).toBe("2026-11-30T12:30:00.000Z");
  });

  it("maps feed stations to station ids and official levels", async () => {
    const data = await buildAirPulseData(fetcher());
    const central = data.readings.find((r) => r.stationId === "central-western")!;
    expect(central.value).toBe(5);
    expect(central.level).toBe("moderate");
    const roadside = data.readings.filter((r) => ["central", "causeway-bay", "mong-kok"].includes(r.stationId));
    expect(roadside).toHaveLength(3);
  });

  it("degrades to history + weather when the current AQHI feed fails", async () => {
    const data = await buildAirPulseData(fetcher([AQHI_SOURCE_URL]));
    expect(data.ok).toBe(false);
    expect(data.readings).toEqual([]);
    expect(data.sources.aqhi.status).toBe("error");
    expect(data.sources.aqhi.message).toBeTruthy();
    expect(Object.keys(data.history)).toHaveLength(18);
    expect(data.hko.status).toBe("ok");
  });

  it("keeps the hero alive when only the 24h feed fails", async () => {
    const data = await buildAirPulseData(fetcher([AQHI_HISTORY_SOURCE_URL]));
    expect(data.ok).toBe(true);
    expect(data.readings).toHaveLength(18);
    expect(data.history).toEqual({});
    expect(data.sources.history.status).toBe("error");
  });

  it("keeps AQHI data when the HKO feed fails", async () => {
    const data = await buildAirPulseData(fetcher([HKO_RHRREAD_URL]));
    expect(data.ok).toBe(true);
    expect(data.hko.status).toBe("error");
    expect(data.hko.uvIndex).toBeNull();
    expect(data.sources.hko.status).toBe("error");
  });

  it("reports a parser failure instead of throwing", async () => {
    const data = await buildAirPulseData(async (input: string | URL | Request) => {
      const url = String(input);
      if (url === AQHI_SOURCE_URL) return new Response("<html>blocked</html>", { status: 200 });
      return new Response(okBody[url] ?? "", { status: 200 });
    });
    expect(data.ok).toBe(false);
    expect(data.sources.aqhi.status).toBe("error");
    expect(data.sources.aqhi.message).toContain("未能辨識");
  });
});

describe("getAirPulseData fallback", () => {
  it("serves the last good payload, marked stale, when every source fails", async () => {
    vi.stubGlobal("fetch", fetcher());
    const first = await getAirPulseData();
    expect(first.stale).toBe(false);
    expect(first.readings).toHaveLength(18);

    vi.stubGlobal("fetch", fetcher([AQHI_SOURCE_URL, AQHI_HISTORY_SOURCE_URL, HKO_RHRREAD_URL]));
    const second = await getAirPulseData();
    expect(second.stale).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.readings).toHaveLength(18);
    expect(second.hko.uvIndex).toBe(7);
    expect(second.sources.aqhi.status).toBe("error");
  });

  it("returns a degraded cold-start payload when nothing ever loaded", async () => {
    vi.stubGlobal("fetch", fetcher([AQHI_SOURCE_URL, AQHI_HISTORY_SOURCE_URL, HKO_RHRREAD_URL]));
    const data = await getAirPulseData();
    expect(data.ok).toBe(false);
    expect(data.stale).toBe(false);
    expect(data.readings).toEqual([]);
  });
});
