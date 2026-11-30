import { describe, expect, it } from "vitest";
import { buildAdvice, uvGuidance } from "@/lib/advice";
import { parseHkoRhrread } from "@/lib/hko";
import type { AdviceAudience, AqhiLevel, HkoSnapshot } from "@/lib/types";

const dayHko = parseHkoRhrread({ uvindex: 9, uvintensity: "甚高", temperature: 31, humidity: 70 });
const nightHko = parseHkoRhrread({ uvindex: "", temperature: 22, humidity: 80 });
const errorHko: HkoSnapshot = {
  ...nightHko,
  status: "error",
  temperature: null,
  humidity: null,
};

const AUDIENCES: AdviceAudience[] = ["general", "sensitive", "exercise"];
const LEVELS: { level: AqhiLevel; value: number }[] = [
  { level: "low", value: 2 },
  { level: "moderate", value: 5 },
  { level: "high", value: 7 },
  { level: "veryHigh", value: 9 },
  { level: "serious", value: 11 },
];

describe("buildAdvice", () => {
  it("covers all five levels for all three audiences with usable content", () => {
    for (const audience of AUDIENCES) {
      for (const { level, value } of LEVELS) {
        const advice = buildAdvice({ aqhi: value, level, audience, hko: dayHko });
        expect(advice.headline.length).toBeGreaterThan(3);
        expect(advice.summary.length).toBeGreaterThan(10);
        expect(advice.actions.length).toBeGreaterThanOrEqual(3);
        expect(advice.audience).toBe(audience);
      }
    }
  });

  it("maps escalating AQHI levels to escalating tone", () => {
    expect(buildAdvice({ aqhi: 2, level: "low", audience: "general", hko: nightHko }).tone).toBe("good");
    expect(buildAdvice({ aqhi: 5, level: "moderate", audience: "general", hko: nightHko }).tone).toBe("fair");
    expect(buildAdvice({ aqhi: 7, level: "high", audience: "general", hko: nightHko }).tone).toBe("caution");
    expect(buildAdvice({ aqhi: 9, level: "veryHigh", audience: "general", hko: nightHko }).tone).toBe("alert");
    expect(buildAdvice({ aqhi: 11, level: "serious", audience: "general", hko: nightHko }).tone).toBe("danger");
  });

  it("tells sensitive people to stay indoors at serious levels", () => {
    const advice = buildAdvice({ aqhi: 11, level: "serious", audience: "sensitive", hko: dayHko });
    expect(advice.headline).toContain("留在家中");
    expect(advice.actions.join(" ")).toContain("不要外出");
  });

  it("tells runners to stop outdoor training at serious levels", () => {
    const advice = buildAdvice({ aqhi: 11, level: "serious", audience: "exercise", hko: dayHko });
    expect(advice.headline).toContain("停止");
    expect(advice.actions.join(" ")).toContain("室內");
  });

  it("keeps general advice permissive at low levels", () => {
    const advice = buildAdvice({ aqhi: 2, level: "low", audience: "general", hko: nightHko });
    expect(advice.headline).toContain("如常");
    expect(advice.tone).toBe("good");
  });

  it("adds strong UV protection when the UV index is very high", () => {
    const advice = buildAdvice({ aqhi: 3, level: "low", audience: "general", hko: dayHko });
    expect(advice.headline).toContain("紫外線");
    expect(advice.actions.join(" ")).toContain("SPF 50+");
    expect(advice.uvNote).toContain("甚高");
  });

  it("raises the exercise headline when UV is strong but air is clean", () => {
    const advice = buildAdvice({ aqhi: 2, level: "low", audience: "exercise", hko: dayHko });
    expect(advice.headline).toContain("紫外線");
  });

  it("explains missing UV data at night", () => {
    const advice = buildAdvice({ aqhi: 5, level: "moderate", audience: "general", hko: nightHko });
    expect(advice.uvIndex).toBeNull();
    expect(advice.uvNote).toContain("晚上");
  });

  it("does not invent UV data when the weather feed failed", () => {
    const advice = buildAdvice({ aqhi: 5, level: "moderate", audience: "general", hko: errorHko });
    expect(advice.uvIndex).toBeNull();
    expect(advice.uvNote).toContain("晚上");
  });

  it("warns outdoor exercisers to avoid roads at moderate levels", () => {
    const advice = buildAdvice({ aqhi: 5, level: "moderate", audience: "exercise", hko: nightHko });
    expect(advice.actions.join(" ")).toContain("路");
  });
});

describe("uvGuidance", () => {
  it("uses five UV bands plus a night fallback", () => {
    expect(uvGuidance(null).note).toContain("晚上");
    expect(uvGuidance(1).note).toContain("低");
    expect(uvGuidance(4).note).toContain("中等");
    expect(uvGuidance(7).note).toContain("高");
    expect(uvGuidance(9).strong).toBe(true);
    expect(uvGuidance(12).note).toContain("極高");
    expect(uvGuidance(12).action).toContain("SPF 50+");
  });
});
