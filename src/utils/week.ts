// ============================================================
// Sleep Score – Week helpers (Monday-based weeks)
// ============================================================

export const DAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/**
 * Returns the Monday that starts the week containing the given date.
 * Works in local time (a week is Mon 00:00 → Sun 23:59 in the user's TZ).
 */
export function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay(); // 0 = Sun, 1 = Mon, … 6 = Sat
  const diff = dow === 0 ? -6 : 1 - dow; // shift back to Monday
  d.setDate(d.getDate() + diff);
  return d;
}

/** Returns the Monday of the current week. */
export function getCurrentWeekStart(): Date {
  return getMondayOfWeek(new Date());
}

/** Formats a Date as an ISO date string "YYYY-MM-DD" (local time, not UTC). */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses an ISO date string "YYYY-MM-DD" into a local Date at midnight. */
export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Returns 0–6 for the day of the week, where 0 = Monday … 6 = Sunday.
 * This matches our DB `day_of_week` column.
 */
export function getDayOfWeekIndex(date: Date): number {
  const dow = date.getDay(); // 0 = Sun … 6 = Sat
  return dow === 0 ? 6 : dow - 1; // convert to 0 = Mon … 6 = Sun
}

/** Builds the composite id used for a sleep score row. */
export function buildSleepScoreId(weekStartDate: string, player: string, dayOfWeek: number): string {
  return `${weekStartDate}_${player}_${dayOfWeek}`;
}

/** Formats a week range for display, e.g. "7–13 Sep 2026". */
export function formatWeekRange(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);

  const sameMonth = monday.getMonth() === sunday.getMonth();
  const sameYear = monday.getFullYear() === sunday.getFullYear();

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  if (sameMonth && sameYear) {
    return `${monday.getDate()}–${sunday.getDate()} ${months[monday.getMonth()]} ${monday.getFullYear()}`;
  }
  if (sameYear) {
    return `${monday.getDate()} ${months[monday.getMonth()]} – ${sunday.getDate()} ${months[sunday.getMonth()]} ${monday.getFullYear()}`;
  }
  return `${monday.getDate()} ${months[monday.getMonth()]} ${monday.getFullYear()} – ${sunday.getDate()} ${months[sunday.getMonth()]} ${sunday.getFullYear()}`;
}

/** Returns the 7 dates (Mon–Sun) for the week starting on the given Monday. */
export function getWeekDates(monday: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d;
  });
}
