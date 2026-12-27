import { describe, expect, it } from 'vitest'
import type { AppState } from '../types'
import { validateState } from './storage'

function stateWithRest(restSeconds?: number): AppState {
  return {
    schemaVersion: 1,
    onboardingDone: true,
    profile: null,
    workouts: [],
    activePlan: null,
    ...(restSeconds !== undefined ? { restSeconds } : {}),
  }
}

describe('restSeconds in saved state', () => {
  it('round-trips a valid rest setting and keeps old states without one', () => {
    const withRest = stateWithRest(120)
    expect(validateState(withRest)).toEqual(withRest)
    const legacy = stateWithRest()
    expect(validateState(legacy)).toEqual(legacy)
    expect('restSeconds' in validateState(legacy)).toBe(false)
  })

  it('rejects out-of-range or non-integer rest settings', () => {
    expect(() => validateState(stateWithRest(5))).toThrow(/15–600/)
    expect(() => validateState(stateWithRest(601))).toThrow(/15–600/)
    expect(() => validateState(stateWithRest(90.5))).toThrow(/15–600/)
  })
})
