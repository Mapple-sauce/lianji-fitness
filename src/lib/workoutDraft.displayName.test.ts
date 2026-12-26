import { describe, expect, it } from 'vitest'
import type { Workout } from '../types'
import { todayKey } from './date'
import { draftFromWorkout, emptyWorkoutDraft, validateWorkoutDraft } from './workoutDraft'

describe('exercise displayName in workout drafts', () => {
  it('is preserved when copying a saved workout for editing and passes validation', () => {
    const now = '2026-12-26T10:00:00.000Z'
    const saved: Workout = {
      id: 'w1',
      date: todayKey(),
      bodyParts: ['chest'],
      exercises: [
        {
          exerciseId: 'barbell-bench-press',
          sets: [{ weightKg: 40, reps: 8 }],
          displayName: '学校卧推',
        },
      ],
      createdAt: now,
      updatedAt: now,
    }
    const draft = draftFromWorkout(saved)
    expect(draft.exercises[0].displayName).toBe('学校卧推')
    expect(draft.exercises[0].sets).not.toBe(saved.exercises[0].sets)
    expect(validateWorkoutDraft(draft, todayKey())).toEqual([])
  })

  it('rejects an overlong displayName in a draft', () => {
    const draft = emptyWorkoutDraft(todayKey())
    draft.exercises.push({
      exerciseId: 'barbell-bench-press',
      sets: [{ weightKg: 40, reps: 8 }],
      displayName: '长'.repeat(41),
    })
    expect(validateWorkoutDraft(draft, todayKey()).join(' ')).toContain('动作名字')
  })
})
