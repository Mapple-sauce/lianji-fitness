import { describe, expect, it } from 'vitest'
import type { AppState, WorkoutExercise } from '../types'
import { todayKey } from './date'
import { validateState } from './storage'

function stateWith(exercise: WorkoutExercise): unknown {
  const now = '2026-12-26T10:00:00.000Z'
  return {
    schemaVersion: 1,
    onboardingDone: true,
    profile: null,
    workouts: [
      {
        id: 'w1',
        date: todayKey(),
        bodyParts: ['chest'],
        exercises: [exercise],
        createdAt: now,
        updatedAt: now,
      },
    ],
    activePlan: null,
  }
}

describe('per-log exercise displayName', () => {
  it('is optional and survives validation', () => {
    const state = validateState(stateWith({ exerciseId: 'barbell-bench-press', sets: [{ weightKg: 40, reps: 8 }] }))
    expect(state.workouts[0].exercises[0].displayName).toBeUndefined()

    const renamed = validateState(
      stateWith({
        exerciseId: 'barbell-bench-press',
        sets: [{ weightKg: 40, reps: 8 }],
        displayName: '学校卧推',
      }),
    ) as AppState
    expect(renamed.workouts[0].exercises[0].displayName).toBe('学校卧推')
  })

  it('rejects names that are too long or not strings', () => {
    expect(() =>
      validateState(
        stateWith({
          exerciseId: 'barbell-bench-press',
          sets: [{ weightKg: 40, reps: 8 }],
          displayName: '长'.repeat(41),
        }),
      ),
    ).toThrow(/40/)
    expect(() =>
      validateState(
        stateWith({
          exerciseId: 'barbell-bench-press',
          sets: [{ weightKg: 40, reps: 8 }],
          displayName: 123,
        } as unknown as WorkoutExercise),
      ),
    ).toThrow(/40/)
  })
})
