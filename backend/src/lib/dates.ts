// Date helpers. All "day" math is done in the user's timezone where it matters,
// but for the MVP we normalize to the server's local boundaries which keeps the
// logic simple and predictable. Times are stored in UTC by Postgres.

export function startOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function endOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(23, 59, 59, 999);
  return r;
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// Monday-based week start (ISO). Returns 00:00 of the Monday for the given date.
export function startOfWeek(d: Date): Date {
  const r = startOfDay(d);
  const day = r.getDay(); // 0=Sun .. 6=Sat
  const diff = (day + 6) % 7; // days since Monday
  return addDays(r, -diff);
}

export function endOfWeek(d: Date): Date {
  return endOfDay(addDays(startOfWeek(d), 6));
}

// 0=Sun..6=Sat -> is the date a configured weekday (office day)?
export function isWeekend(d: Date, officeDays: number[]): boolean {
  return !officeDays.includes(d.getDay());
}

// Date-only (midnight) value suitable for @db.Date columns.
export function dateOnly(d: Date): Date {
  return startOfDay(d);
}
