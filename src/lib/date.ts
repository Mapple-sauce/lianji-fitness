/** Local-calendar helpers. All date keys are local YYYY-MM-DD strings. */

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
export const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** Format a Date in local time as YYYY-MM-DD. */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** Today's local date key. */
export function todayKey(now: Date = new Date()): string {
  return toDateKey(now)
}

/** True only for a real calendar date written as YYYY-MM-DD. */
export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = DATE_KEY_RE.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const d = new Date(year, month - 1, day)
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day
}

/** Parse YYYY-MM-DD as local midnight (never UTC). */
export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Add signed days to a local date key. */
export function addDays(key: string, amount: number): string {
  const d = parseDateKey(key)
  d.setDate(d.getDate() + amount)
  return toDateKey(d)
}

/** Signed whole-day difference, later − earlier. */
export function daysBetween(from: string, to: string): number {
  const a = parseDateKey(from)
  const b = parseDateKey(to)
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((utcB - utcA) / 86_400_000)
}

/** Weekday number: Sunday = 0, Monday = 1, … Saturday = 6. */
export function weekdayOf(key: string): number {
  return parseDateKey(key).getDay()
}

export function weekdayLabel(weekday: number): string {
  return WEEKDAY_LABELS[((weekday % 7) + 7) % 7]
}

/** Monday of the week containing key. */
export function startOfWeek(key: string): string {
  const d = parseDateKey(key)
  const offset = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - offset)
  return toDateKey(d)
}

/** Sunday of the week containing key. */
export function endOfWeek(key: string): string {
  return addDays(startOfWeek(key), 6)
}

export function startOfMonth(key: string): string {
  const d = parseDateKey(key)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-01`
}

export function endOfMonth(key: string): string {
  const d = parseDateKey(key)
  return toDateKey(new Date(d.getFullYear(), d.getMonth() + 1, 0))
}

/** 42 local date keys, always starting on a Monday, covering the month of anchorKey. */
export function monthGrid(anchorKey: string): string[] {
  const first = startOfWeek(startOfMonth(anchorKey))
  return Array.from({ length: 42 }, (_, i) => addDays(first, i))
}

export function formatMonthTitle(key: string): string {
  const d = parseDateKey(key)
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月`
}

export function formatDateTitle(key: string): string {
  const d = parseDateKey(key)
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${weekdayLabel(d.getDay())}`
}

export function formatShortDate(key: string): string {
  return formatDateTitle(key)
}
