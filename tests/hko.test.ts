import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseHkoRhrread, uvIntensityFor } from "@/lib/hko";

function json(name: string): unknown {
  const raw = fs.readFileSync(path.join(process.cwd(), "tests", "fixtures", name), "utf-8");
  return JSON.parse(raw);
}

describe("parseHkoRhrread", () => {
  it("reads temperature, humidity and update time", () => {
    const hko = parseHkoRhrread(json("hko-night.json"));
    expect(hko.status).toBe("ok");
    expect(hko.temperature).toBe(23);
    expect(hko.humidity).toBe(74);
    expect(hko.temperatureMin).toBe(19);
    expect(hko.temperatureMax).toBe(23);
    expect(hko.updateTime).toBe("2026-11-30T13:02:00.000Z");
  });

  it("returns a null UV index at night when the field is empty", () => {
    const hko = parseHkoRhrread(json("hko-night.json"));
    expect(hko.uvIndex).toBeNull();
    expect(hko.uvIntensity).toBeNull();
  });

  it("reads a numeric UV index with its Chinese intensity", () => {
    const hko = parseHkoRhrread(json("hko-day.json"));
    expect(hko.uvIndex).toBe(7);
    expect(hko.uvIntensity).toBe("高");
  });

  it("derives UV intensity when the feed omits it", () => {
    const hko = parseHkoRhrread({ uvindex: "9", temperature: { data: [] } });
    expect(hko.uvIndex).toBe(9);
    expect(hko.uvIntensity).toBe("甚高");
  });

  it("keeps weather warning text", () => {
    const hko = parseHkoRhrread({ warningMessage: "強烈季候風信號現正生效。", uvindex: 2 });
    expect(hko.warningMessage).toBe("強烈季候風信號現正生效。");
  });

  it("returns an error snapshot for junk payloads", () => {
    expect(parseHkoRhrread(null).status).toBe("error");
    expect(parseHkoRhrread("oops").status).toBe("error");
    expect(parseHkoRhrread({}).uvIndex).toBeNull();
  });
});

describe("uvIntensityFor", () => {
  it.each([
    [0, "低"],
    [2, "低"],
    [3, "中"],
    [5, "中"],
    [6, "高"],
    [7, "高"],
    [8, "甚高"],
    [10, "甚高"],
    [11, "極高"],
    [15, "極高"],
  ])("maps UV %i to %s", (index, label) => {
    expect(uvIntensityFor(index)).toBe(label);
  });
});
