import { describe, expect, it } from 'vitest'
import {
  DEFAULT_REST_SECONDS,
  MAX_REST_SECONDS,
  MIN_REST_SECONDS,
  getRestSeconds,
  isValidRestSeconds,
  stepRestSeconds,
} from './rest'

describe('rest-time setting', () => {
  it('defaults to 90 seconds for missing or invalid values', () => {
    expect(DEFAULT_REST_SECONDS).toBe(90)
    expect(getRestSeconds(null)).toBe(90)
    expect(getRestSeconds({})).toBe(90)
    expect(getRestSeconds({ restSeconds: 12 })).toBe(90)
    expect(getRestSeconds({ restSeconds: 90 })).toBe(90)
    expect(getRestSeconds({ restSeconds: 120 })).toBe(120)
  })

  it('accepts only whole seconds from 15 to 600', () => {
    expect(isValidRestSeconds(MIN_REST_SECONDS)).toBe(true)
    expect(isValidRestSeconds(MAX_REST_SECONDS)).toBe(true)
    expect(isValidRestSeconds(14)).toBe(false)
    expect(isValidRestSeconds(601)).toBe(false)
    expect(isValidRestSeconds(90.5)).toBe(false)
    expect(isValidRestSeconds('90')).toBe(false)
    expect(isValidRestSeconds(null)).toBe(false)
  })

  it('steps by 15 seconds and clamps to the allowed range', () => {
    expect(stepRestSeconds(90, 15)).toBe(105)
    expect(stepRestSeconds(90, -15)).toBe(75)
    expect(stepRestSeconds(15, -15)).toBe(15)
    expect(stepRestSeconds(600, 15)).toBe(600)
    expect(stepRestSeconds(999, 15)).toBe(105)
  })
})
