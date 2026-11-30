import { describe, expect, it } from "vitest";
import { formatHktDateTime, formatHktHour, formatHktTime, formatRelative, percent, signed } from "@/lib/format";

describe("HKT formatting", () => {
  it("renders UTC timestamps in Hong Kong time", () => {
    expect(formatHktTime("2026-11-30T12:30:00.000Z")).toBe("20:30");
    expect(formatHktHour("2026-11-29T16:00:00.000Z")).toBe("00:00");
  });

  it("handles null and invalid timestamps", () => {
    expect(formatHktTime(null)).toBe("—");
    expect(formatHktDateTime("not-a-date")).toBe("—");
  });

  it("formats a full Hong Kong date and time", () => {
    const text = formatHktDateTime("2026-11-30T12:30:00.000Z");
    expect(text).toContain("11月30日");
    expect(text).toContain("20:30");
  });
});

describe("relative time", () => {
  const now = new Date("2026-11-30T13:00:00.000Z").getTime();

  it("describes recent updates", () => {
    expect(formatRelative("2026-11-30T12:59:40.000Z", now)).toBe("剛剛");
    expect(formatRelative("2026-11-30T12:45:00.000Z", now)).toBe("15 分鐘前");
    expect(formatRelative("2026-11-30T11:00:00.000Z", now)).toBe("2 小時前");
    expect(formatRelative("2026-11-29T13:00:00.000Z", now)).toBe("1 日前");
  });

  it("never shows a negative age", () => {
    expect(formatRelative("2026-11-30T13:05:00.000Z", now)).toBe("剛剛");
  });
});

describe("signed and percent", () => {
  it("adds a plus sign to positive differences", () => {
    expect(signed(2)).toBe("+2");
    expect(signed(0)).toBe("0");
    expect(signed(-3)).toBe("-3");
  });

  it("rounds percentage differences", () => {
    expect(percent(1, 5)).toBe(20);
    expect(percent(2, 3)).toBe(67);
    expect(percent(1, 0)).toBe(0);
  });
});
