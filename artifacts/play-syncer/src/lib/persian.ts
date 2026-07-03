/** Convert Western (ASCII) digits to Persian/Eastern Arabic digits */
export function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
}

/** Convert Gregorian date to Jalaali (Shamsi) — pure TS, no dependencies */
export function toJalaali(
  gy: number,
  gm: number,
  gd: number,
): [number, number, number] {
  const g_d_no = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const g_y = gy - 1600;
  const g_m = gm - 1;
  const g_d = gd - 1;

  let g_d_no2 =
    365 * g_y +
    Math.floor((g_y + 3) / 4) -
    Math.floor((g_y + 99) / 100) +
    Math.floor((g_y + 399) / 400);
  for (let i = 0; i < g_m; ++i) g_d_no2 += g_d_no[i];
  if (
    g_m > 1 &&
    ((g_y % 4 === 0 && g_y % 100 !== 0) || g_y % 400 === 0)
  )
    ++g_d_no2;
  g_d_no2 += g_d;

  const j_d_no = g_d_no2 - 79;
  const j_np = Math.floor(j_d_no / 12053);
  let j_d_no2 = j_d_no % 12053;

  let jy = 979 + 33 * j_np + 4 * Math.floor(j_d_no2 / 1461);
  j_d_no2 %= 1461;

  if (j_d_no2 >= 366) {
    jy += Math.floor((j_d_no2 - 1) / 365);
    j_d_no2 = (j_d_no2 - 1) % 365;
  }

  const months = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
  let jm = 1;
  let jd = 1;
  for (let i = 11; i >= 0; --i) {
    if (j_d_no2 >= months[i]) {
      jm = i + 1;
      jd = j_d_no2 - months[i] + 1;
      break;
    }
  }

  return [jy, jm, jd];
}

const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/**
 * Extract year/month/day in Asia/Tehran timezone from any date.
 * This is critical — Replit servers run on UTC; without explicit timezone,
 * dates near midnight shift to the wrong Gregorian day before conversion.
 */
function getTehranDateParts(d: Date): [number, number, number] {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = fmt.formatToParts(d);
  const year = parseInt(parts.find((p) => p.type === "year")!.value, 10);
  const month = parseInt(parts.find((p) => p.type === "month")!.value, 10);
  const day = parseInt(parts.find((p) => p.type === "day")!.value, 10);
  return [year, month, day];
}

/** Format an ISO date string as full Persian Shamsi date (Tehran-aware) */
export function formatPersianDate(isoDate: string): string {
  const d = new Date(isoDate);
  const [gy, gm, gd] = getTehranDateParts(d);
  const [jy, jm, jd] = toJalaali(gy, gm, gd);
  return `${toPersianDigits(jd)} ${PERSIAN_MONTHS[jm - 1]} ${toPersianDigits(jy)}`;
}

/** Format time portion (HH:MM) in Tehran timezone with Persian digits */
export function formatPersianTime(isoDate: string): string {
  const d = new Date(isoDate);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const h = parts.find((p) => p.type === "hour")!.value;
  const m = parts.find((p) => p.type === "minute")!.value;
  return toPersianDigits(`${h}:${m}`);
}
