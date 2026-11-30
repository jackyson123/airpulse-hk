const HKT_OFFSET_MS = 8 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

/**
 * Hong Kong has used UTC+8 with no daylight saving since 1979, so shifting the
 * timestamp and reading UTC fields gives identical text on the server and in
 * every browser (Intl output can differ between ICU builds and cause hydration
 * mismatches).
 */
function hktParts(iso: string | null): {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
} | null {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return null;
  const d = new Date(time + HKT_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 20:30 */
export function formatHktTime(iso: string | null): string {
  const p = hktParts(iso);
  if (!p) return "—";
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** 20:00 */
export function formatHktHour(iso: string | null): string {
  const p = hktParts(iso);
  if (!p) return "—";
  return `${pad(p.hour)}:00`;
}

/** 11月30日（一）20:30 */
export function formatHktDateTime(iso: string | null): string {
  const p = hktParts(iso);
  if (!p) return "—";
  return `${p.month}月${p.day}日（${WEEKDAYS[p.weekday]}）${pad(p.hour)}:${pad(p.minute)}`;
}

/** 11月30日 */
export function formatHktDay(iso: string | null): string {
  const p = hktParts(iso);
  if (!p) return "—";
  return `${p.month}月${p.day}日`;
}

/** 剛剛 / 5 分鐘前 / 2 小時前 */
export function formatRelative(iso: string | null, nowMs = Date.now()): string {
  const time = iso ? new Date(iso).getTime() : Number.NaN;
  if (Number.isNaN(time)) return "—";
  const diff = Math.max(0, nowMs - time);
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "剛剛";
  if (minutes < 60) return `${minutes} 分鐘前`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} 小時前`;
  return `${Math.round(hours / 24)} 日前`;
}

export function signed(n: number): string {
  if (n > 0) return `+${n}`;
  return `${n}`;
}

export function percent(part: number, whole: number): number {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}
