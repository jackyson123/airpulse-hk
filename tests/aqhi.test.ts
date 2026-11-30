import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  LEVELS,
  LEVEL_ORDER,
  classifyAqhi,
  levelOf,
  parseAqhiCurrent,
  parseAqhiHistory,
} from "@/lib/aqhi";

function fixture(name: string): string {
  return fs.readFileSync(path.join(process.cwd(), "tests", "fixtures", name), "utf-8");
}

const currentXml = fixture("aqhi-now.xml");
const historyXml = fixture("aqhi-24h.xml");

describe("parseAqhiCurrent", () => {
  it("parses all 18 EPD stations from the live feed", () => {
    const parsed = parseAqhiCurrent(currentXml);
    expect(parsed.items).toHaveLength(18);
    const names = parsed.items.map((i) => i.name);
    expect(names).toContain("中西區");
    expect(names).toContain("銅鑼灣");
    expect(names).toContain("塔門");
  });

  it("splits 15 general and 3 roadside stations", () => {
    const parsed = parseAqhiCurrent(currentXml);
    expect(parsed.items.filter((i) => i.type === "general")).toHaveLength(15);
    expect(parsed.items.filter((i) => i.type === "roadside")).toHaveLength(3);
    expect(parsed.items.filter((i) => i.type === "roadside").map((i) => i.name).sort()).toEqual(
      ["中環", "旺角", "銅鑼灣"].sort(),
    );
  });

  it("reads station value, plus flag and Chinese level", () => {
    const parsed = parseAqhiCurrent(currentXml);
    const central = parsed.items.find((i) => i.name === "中西區")!;
    expect(central.value).toBe(5);
    expect(central.plus).toBe(false);
    expect(central.levelZh).toBe("中");
    const tungChung = parsed.items.find((i) => i.name === "東涌")!;
    expect(tungChung.value).toBe(3);
    expect(tungChung.levelZh).toBe("低");
  });

  it("keeps the feed timestamp as ISO 8601", () => {
    const parsed = parseAqhiCurrent(currentXml);
    expect(parsed.publishedAt).toBe("2026-11-30T12:30:00.000Z");
    expect(parsed.items.every((i) => i.updatedAt === parsed.publishedAt)).toBe(true);
  });

  it("marks a 10+ reading as plus and 嚴重", () => {
    const xml = `<rss><channel><pubDate>Mon, 30 Nov 2026 20:30:00 +0800</pubDate>
      <item><title>中西區</title><description><![CDATA[中西區 - 一般監測站: 10+ 嚴重 - 2026年11月30日 (星期一)]]></description></item>
    </channel></rss>`;
    const parsed = parseAqhiCurrent(xml);
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].value).toBe(10);
    expect(parsed.items[0].plus).toBe(true);
    expect(classifyAqhi(parsed.items[0].value, parsed.items[0].plus)).toBe("serious");
  });

  it("drops station names that are not real EPD stations", () => {
    const xml = `<rss><channel><pubDate>Mon, 30 Nov 2026 20:30:00 +0800</pubDate>
      <item><title>火星</title><description><![CDATA[火星 - 一般監測站: 3 低 - 2026年11月30日 (星期一)]]></description></item>
    </channel></rss>`;
    expect(parseAqhiCurrent(xml).items).toHaveLength(0);
  });

  it("returns empty output for junk instead of throwing", () => {
    const parsed = parseAqhiCurrent("<html><body>Service unavailable</body></html>");
    expect(parsed.items).toEqual([]);
    expect(parsed.publishedAt).toBeNull();
    expect(parseAqhiCurrent("").items).toEqual([]);
  });
});

describe("classifyAqhi", () => {
  it.each([
    [0, "low"],
    [1, "low"],
    [3, "low"],
    [4, "moderate"],
    [6, "moderate"],
    [7, "high"],
    [8, "veryHigh"],
    [10, "veryHigh"],
    [11, "serious"],
    [15, "serious"],
  ] as const)("classifies %i as %s", (value, level) => {
    expect(classifyAqhi(value)).toBe(level);
  });

  it("treats the plus flag as serious even at 10", () => {
    expect(classifyAqhi(10, true)).toBe("serious");
  });

  it("levelOf returns the official metadata", () => {
    expect(levelOf(5).labelZh).toBe("中");
    expect(levelOf(9).labelZh).toBe("甚高");
  });
});

describe("EPD colour scale", () => {
  it("defines five distinct official bands", () => {
    expect(LEVEL_ORDER).toEqual(["low", "moderate", "high", "veryHigh", "serious"]);
    const colors = LEVEL_ORDER.map((k) => LEVELS[k].color);
    expect(new Set(colors).size).toBe(5);
    expect(LEVELS.low.color).toBe("#10b981");
    expect(LEVELS.moderate.color).toBe("#f59e0b");
    expect(LEVELS.high.color).toBe("#ef4444");
    expect(LEVELS.veryHigh.color).toBe("#8b5cf6");
    expect(LEVELS.serious.color).toBe("#9f1239");
  });
});

describe("parseAqhiHistory", () => {
  it("parses 24 hourly readings for each of the 18 stations", () => {
    const history = parseAqhiHistory(historyXml);
    expect(Object.keys(history)).toHaveLength(18);
    for (const name of Object.keys(history)) {
      expect(history[name]).toHaveLength(24);
    }
    expect(Object.values(history).reduce((n, arr) => n + arr.length, 0)).toBe(432);
  });

  it("sorts each station ascending and converts HKT to UTC", () => {
    const history = parseAqhiHistory(historyXml);
    const central = history["中西區"];
    expect(central[0].time).toBe("2026-11-29T13:00:00.000Z");
    expect(central[central.length - 1].time).toBe("2026-11-30T12:00:00.000Z");
    const times = central.map((p) => p.time);
    expect([...times].sort()).toEqual(times);
  });

  it("keeps numeric AQHI values in range", () => {
    const history = parseAqhiHistory(historyXml);
    for (const points of Object.values(history)) {
      for (const p of points) {
        expect(p.aqhi).toBeGreaterThanOrEqual(1);
        expect(p.aqhi).toBeLessThanOrEqual(11);
      }
    }
  });

  it("ignores unknown stations and malformed items", () => {
    const xml = `<AQHI24HrReport><item><type>一般監測站</type><StationName>火星</StationName><DateTime>Sun, 29 Nov 2026 21:00:00 +0800</DateTime><aqhi>4</aqhi></item>
      <item><StationName>中西區</StationName><DateTime>bad-date</DateTime><aqhi>4</aqhi></item>
      <item><StationName>中西區</StationName><DateTime>Sun, 29 Nov 2026 22:00:00 +0800</DateTime></item></AQHI24HrReport>`;
    expect(parseAqhiHistory(xml)).toEqual({});
    expect(parseAqhiHistory("")).toEqual({});
  });
});
