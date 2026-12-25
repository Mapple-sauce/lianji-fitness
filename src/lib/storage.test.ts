import { describe, expect, it } from 'vitest'
import type { AppState, BodyPart } from '../types'
import { addDays, todayKey } from './date'
import {
  STORAGE_KEY,
  clearStoredState,
  createInitialState,
  exportStateFile,
  loadStoredState,
  parseImportedState,
  saveState,
  validateState,
} from './storage'

class MemoryStorage {
  private readonly data = new Map<string, string>()
  getItem(key: string): string | null {
    return this.data.has(key) ? this.data.get(key)! : null
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value)
  }
  removeItem(key: string): void {
    this.data.delete(key)
  }
}

function fixture(): AppState {
  const today = todayKey()
  const stamp = new Date().toISOString()
  return {
    schemaVersion: 1,
    onboardingDone: true,
    profile: { goal: 'muscle', experience: 'new', daysPerWeek: 3, equipment: 'gym' },
    workouts: [
      {
        id: 'w1',
        date: addDays(today, -1),
        bodyParts: ['chest', 'arms'],
        exercises: [
          {
            exerciseId: 'barbell-bench-press',
            sets: [
              { weightKg: 40, reps: 8 },
              { weightKg: null, reps: 10 },
            ],
          },
        ],
        durationMin: 45,
        notes: '状态不错',
        createdAt: stamp,
        updatedAt: stamp,
      },
    ],
    activePlan: {
      planId: 'beginner-fullbody',
      startedOn: today,
      weekdayToPlanDay: {
        '1': 'beginner-fullbody-a',
        '3': 'beginner-fullbody-b',
        '5': 'beginner-fullbody-c',
      },
    },
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

describe('initial state and load/save', () => {
  it('creates the clean first-use state', () => {
    expect(createInitialState()).toEqual({
      schemaVersion: 1,
      onboardingDone: false,
      profile: null,
      workouts: [],
      activePlan: null,
    })
  })

  it('treats a missing storage key as a fresh start', () => {
    const result = loadStoredState(new MemoryStorage())
    expect(result).toEqual({ ok: true, state: createInitialState() })
  })

  it('round-trips a valid state through saveState/loadStoredState', () => {
    const storage = new MemoryStorage()
    const state = fixture()
    saveState(storage, state)
    expect(loadStoredState(storage)).toEqual({ ok: true, state })
  })

  it('clears the stored state', () => {
    const storage = new MemoryStorage()
    saveState(storage, fixture())
    clearStoredState(storage)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('reports corrupt JSON without modifying the stored text', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEY, '{ definitely not json')
    const result = loadStoredState(storage)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.raw).toBe('{ definitely not json')
    expect(storage.getItem(STORAGE_KEY)).toBe('{ definitely not json')
  })

  it('rejects a state with the wrong schema version', () => {
    const bad = clone(fixture())
    ;(bad as { schemaVersion: number }).schemaVersion = 2
    expect(() => validateState(bad)).toThrow(/版本/)
  })
})

describe('validateState', () => {
  it('accepts a minimal body-part-only record with a null profile and no plan', () => {
    const base = fixture()
    const minimal: AppState = {
      schemaVersion: 1,
      onboardingDone: true,
      profile: null,
      activePlan: null,
      workouts: [
        {
          id: 'minimal',
          date: todayKey(),
          bodyParts: ['legs'],
          exercises: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
    }
    expect(validateState(minimal)).toEqual(minimal)
    expect(base.profile).not.toBeNull()
  })

  it('rejects invalid body parts, dates, weights, reps and empty records', () => {
    const badPart = clone(fixture())
    badPart.workouts[0].bodyParts = ['bogus' as unknown as BodyPart]
    expect(() => validateState(badPart)).toThrow()

    const badDate = clone(fixture())
    badDate.workouts[0].date = '2026-02-30'
    expect(() => validateState(badDate)).toThrow()

    const future = clone(fixture())
    future.workouts[0].date = addDays(todayKey(), 1)
    expect(() => validateState(future)).toThrow(/未来/)

    const negativeWeight = clone(fixture())
    negativeWeight.workouts[0].exercises[0].sets[0].weightKg = -1
    expect(() => validateState(negativeWeight)).toThrow()

    const zeroReps = clone(fixture())
    zeroReps.workouts[0].exercises[0].sets[0].reps = 0
    expect(() => validateState(zeroReps)).toThrow()

    const noSets = clone(fixture())
    noSets.workouts[0].exercises[0].sets = []
    expect(() => validateState(noSets)).toThrow()

    const empty = clone(fixture())
    empty.workouts = [{ ...empty.workouts[0], bodyParts: [], exercises: [] }]
    expect(() => validateState(empty)).toThrow()
  })

  it('rejects invalid profile values and invalid current plans', () => {
    const badDays = clone(fixture())
    badDays.profile!.daysPerWeek = 6
    expect(() => validateState(badDays)).toThrow(/天数/)

    const badPlan = clone(fixture())
    badPlan.activePlan!.weekdayToPlanDay = { '1': 'beginner-fullbody-a' }
    expect(() => validateState(badPlan)).toThrow(/2 到/)

    const badWeekday = clone(fixture())
    ;(badWeekday.activePlan!.weekdayToPlanDay as Record<string, string>).x = 'beginner-fullbody-a'
    expect(() => validateState(badWeekday)).toThrow()

    const duplicateDay = clone(fixture())
    duplicateDay.activePlan!.weekdayToPlanDay = { '1': 'beginner-fullbody-a', '3': 'beginner-fullbody-a' }
    expect(() => validateState(duplicateDay)).toThrow(/重复/)

    const futureStart = clone(fixture())
    futureStart.activePlan!.startedOn = addDays(todayKey(), 1)
    expect(() => validateState(futureStart)).toThrow(/未来/)
  })

  it('accepts an export with exportedAt and ignores the extra field', () => {
    const state = fixture()
    const withExportedAt = { ...state, exportedAt: new Date().toISOString() }
    expect(validateState(withExportedAt)).toEqual(state)
  })
})

describe('backup files', () => {
  it('uses fitness-backup-YYYY-MM-DD.json and round-trips through import parsing', () => {
    const state = fixture()
    const file = exportStateFile(state, '2026-12-26')
    expect(file.filename).toBe('fitness-backup-2026-12-26.json')
    expect(file.text.endsWith('\n')).toBe(true)
    expect(parseImportedState(file.text)).toEqual(state)
  })

  it('throws a friendly error for malformed import text or bad shape', () => {
    expect(() => parseImportedState('not json')).toThrow(/JSON/)
    expect(() => parseImportedState(JSON.stringify({ schemaVersion: 1 }))).toThrow()
  })
})
