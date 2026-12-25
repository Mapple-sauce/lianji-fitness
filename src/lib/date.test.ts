import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysBetween,
  endOfMonth,
  endOfWeek,
  formatDateTitle,
  formatMonthTitle,
  formatShortDate,
  isDateKey,
  monthGrid,
  parseDateKey,
  startOfMonth,
  startOfWeek,
  toDateKey,
  todayKey,
  weekdayLabel,
  weekdayOf,
} from './date'

describe('local date keys', () => {
  it('formats a Date as a local YYYY-MM-DD key', () => {
    expect(toDateKey(new Date(2026, 11, 25))).toBe('2026-12-25')
    expect(todayKey(new Date(2026, 0, 2, 23, 59))).toBe('2026-01-02')
  })

  it('parses a key as local midnight, not UTC', () => {
    const d = parseDateKey('2026-12-25')
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(11)
    expect(d.getDate()).toBe(25)
    expect(d.getHours()).toBe(0)
  })

  it('validates real calendar dates only', () => {
    expect(isDateKey('2026-12-25')).toBe(true)
    expect(isDateKey('2024-02-29')).toBe(true)
    expect(isDateKey('2026-02-30')).toBe(false)
    expect(isDateKey('2026-2-3')).toBe(false)
    expect(isDateKey('2026-13-01')).toBe(false)
    expect(isDateKey('')).toBe(false)
    expect(isDateKey(20261225)).toBe(false)
  })

  it('adds days across month, leap-day and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2026-12-25', 0)).toBe('2026-12-25')
  })

  it('computes signed day differences from local dates', () => {
    expect(daysBetween('2026-12-22', '2026-12-25')).toBe(3)
    expect(daysBetween('2026-12-25', '2026-12-22')).toBe(-3)
    expect(daysBetween('2026-12-25', '2026-12-25')).toBe(0)
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
  })

  it('returns weekday numbers with Sunday = 0', () => {
    expect(weekdayOf('2026-12-25')).toBe(5)
    expect(weekdayOf('2026-12-27')).toBe(0)
    expect(weekdayLabel(0)).toBe('周日')
    expect(weekdayLabel(5)).toBe('周五')
    expect(weekdayLabel(6)).toBe('周六')
  })

  it('starts weeks on Monday and ends on Sunday', () => {
    expect(startOfWeek('2026-12-25')).toBe('2026-12-21')
    expect(endOfWeek('2026-12-25')).toBe('2026-12-27')
    expect(startOfWeek('2026-12-27')).toBe('2026-12-21')
    expect(startOfWeek('2026-12-21')).toBe('2026-12-21')
    expect(startOfWeek('2026-12-28')).toBe('2026-12-28')
  })

  it('finds month boundaries in leap and non-leap years', () => {
    expect(startOfMonth('2026-12-25')).toBe('2026-12-01')
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28')
    expect(endOfMonth('2024-02-10')).toBe('2024-02-29')
    expect(startOfMonth('2026-12-31')).toBe('2026-12-01')
  })

  it('builds a 42-cell Monday-first month grid containing padding days', () => {
    const grid = monthGrid('2026-12-01')
    expect(grid).toHaveLength(42)
    expect(grid[0]).toBe('2026-11-30')
    expect(weekdayOf(grid[0])).toBe(1)
    expect(grid).toContain('2026-12-25')
    expect(grid).toContain('2027-01-03')
    expect(new Set(grid).size).toBe(42)
  })

  it('formats Chinese month/date labels', () => {
    expect(formatMonthTitle('2026-12-03')).toBe('2026 年 12 月')
    expect(formatDateTitle('2026-12-25')).toBe('12 月 25 日 · 周五')
    expect(formatShortDate('2026-12-27')).toBe('12 月 27 日 · 周日')
  })
})
