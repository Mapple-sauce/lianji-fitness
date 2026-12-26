import { describe, expect, it } from 'vitest'
import type { Workout } from '../types'
import { PLAN_BY_ID, getPlanDay } from '../data/plans'
import {
  draftFromWorkout,
  draftWithExercise,
  emptyWorkoutDraft,
  setFromPlan,
  validateWorkoutDraft,
} from './workoutDraft'

const DATE = '2026-12-25'
const YESTERDAY = '2026-12-24'
const stamp = '2026-12-24T10:00:00.000Z'

const benchWorkout: Workout = {
  id: 'old-bench',
  date: YESTERDAY,
  bodyParts: ['chest'],
  exercises: [
    {
      exerciseId: 'barbell-bench-press',
      sets: [
        { weightKg: 40, reps: 8 },
        { weightKg: 40, reps: 8 },
        { weightKg: 40, reps: 7 },
      ],
    },
  ],
  createdAt: stamp,
  updatedAt: stamp,
}

describe('empty / copy drafts', () => {
  it('creates an empty, valid-shaped draft for a date', () => {
    const draft = emptyWorkoutDraft(DATE)
    expect(draft.date).toBe(DATE)
    expect(draft.bodyParts).toEqual([])
    expect(draft.exercises).toEqual([])
    expect(typeof draft.id).toBe('string')
    expect(draft.id.length).toBeGreaterThan(5)
    expect(draft.createdAt).toBe(draft.updatedAt)
  })

  it('deep-copies a saved workout for editing so edits do not mutate the original', () => {
    const copy = draftFromWorkout(benchWorkout)
    expect(copy).toEqual(benchWorkout)
    expect(copy).not.toBe(benchWorkout)
    copy.exercises[0].sets[0].reps = 99
    copy.bodyParts.push('back')
    expect(benchWorkout.exercises[0].sets[0].reps).toBe(8)
    expect(benchWorkout.bodyParts).toEqual(['chest'])
  })
})

describe('draftWithExercise', () => {
  it('defaults to 3 sets × 10 with no weight and auto-adds the primary body part', () => {
    const draft = draftWithExercise(emptyWorkoutDraft(DATE), 'pull-up', [])
    expect(draft.exercises).toHaveLength(1)
    expect(draft.exercises[0].exerciseId).toBe('pull-up')
    expect(draft.exercises[0].sets).toEqual([
      { weightKg: null, reps: 10 },
      { weightKg: null, reps: 10 },
      { weightKg: null, reps: 10 },
    ])
    expect(draft.bodyParts).toEqual(['back'])
  })

  it('clones the most recent performance including weights and reps when present', () => {
    const draft = draftWithExercise(emptyWorkoutDraft(DATE), 'barbell-bench-press', [benchWorkout])
    expect(draft.exercises[0].sets).toEqual(benchWorkout.exercises[0].sets)
    expect(draft.exercises[0].sets[0]).not.toBe(benchWorkout.exercises[0].sets[0])
    expect(draft.bodyParts).toEqual(['chest'])
  })

  it('uses the plan target when there is no previous performance', () => {
    const draft = emptyWorkoutDraft(DATE)
    draft.planDayId = 'beginner-fullbody-a'
    const next = draftWithExercise(draft, 'goblet-squat', [])
    expect(next.exercises[0].sets).toHaveLength(3)
    expect(next.exercises[0].sets.every((set) => set.weightKg === null && set.reps === 10)).toBe(true)
    expect(next.bodyParts).toContain('legs')
  })

  it('does not add the same exercise twice and preserves existing body parts', () => {
    const first = draftWithExercise(emptyWorkoutDraft(DATE), 'barbell-bench-press', [])
    const second = draftWithExercise(first, 'barbell-bench-press', [])
    expect(second).toBe(first)
    expect(second.exercises).toHaveLength(1)
  })

  it('throws for an unknown exercise id', () => {
    expect(() => draftWithExercise(emptyWorkoutDraft(DATE), 'nope', [])).toThrow(/不存在/)
  })
})

describe('setFromPlan', () => {
  it('prefills all plan exercises, body parts and planDayId from the template', () => {
    const plan = PLAN_BY_ID['beginner-fullbody']
    const day = getPlanDay(plan, 'beginner-fullbody-a')!
    const draft = setFromPlan('beginner-fullbody', day.id, DATE, [])
    expect(draft.date).toBe(DATE)
    expect(draft.planDayId).toBe(day.id)
    expect(draft.exercises).toHaveLength(day.exercises.length)
    expect(draft.exercises.map((e) => e.exerciseId)).toEqual(day.exercises.map((e) => e.exerciseId))
    expect(draft.bodyParts).toEqual(day.focusBodyParts)
    expect(draft.exercises[0].sets).toHaveLength(day.exercises[0].sets)
    expect(draft.exercises[0].sets.every((set) => set.reps === day.exercises[0].repMin)).toBe(true)
  })

  it('uses previous performance for prefilled exercises when available', () => {
    const draft = setFromPlan('beginner-fullbody', 'beginner-fullbody-a', DATE, [benchWorkout])
    const bench = draft.exercises.find((e) => e.exerciseId === 'barbell-bench-press')!
    expect(bench.sets).toEqual(benchWorkout.exercises[0].sets)
  })

  it('throws for an unknown plan or plan day', () => {
    expect(() => setFromPlan('nope', 'x', DATE, [])).toThrow()
    expect(() => setFromPlan('beginner-fullbody', 'nope', DATE, [])).toThrow()
  })
})

describe('validateWorkoutDraft', () => {
  it('accepts a body-part-only draft and a full plan draft', () => {
    const bodyOnly = emptyWorkoutDraft(DATE)
    bodyOnly.bodyParts = ['legs']
    expect(validateWorkoutDraft(bodyOnly, DATE)).toEqual([])

    const planDraft = setFromPlan('beginner-fullbody', 'beginner-fullbody-a', DATE, [])
    expect(validateWorkoutDraft(planDraft, DATE)).toEqual([])
  })

  it('rejects a future date', () => {
    const draft = emptyWorkoutDraft('2026-12-26')
    draft.bodyParts = ['legs']
    expect(validateWorkoutDraft(draft, DATE)).toContain('训练日期不能晚于今天')
  })

  it('rejects a draft with neither body parts nor exercises', () => {
    expect(validateWorkoutDraft(emptyWorkoutDraft(DATE), DATE)).toContain('请至少选择一个部位，或添加一个动作')
  })

  it('rejects zero reps, negative weight and an empty set list', () => {
    const draft = draftWithExercise(emptyWorkoutDraft(DATE), 'barbell-bench-press', [])
    draft.exercises[0].sets[0].reps = 0
    expect(validateWorkoutDraft(draft, DATE).join(' ')).toMatch(/次数/)
    draft.exercises[0].sets[0].reps = 8
    draft.exercises[0].sets[0].weightKg = -2
    expect(validateWorkoutDraft(draft, DATE).join(' ')).toMatch(/重量/)
    draft.exercises[0].sets[0].weightKg = null
    draft.exercises[0].sets = []
    expect(validateWorkoutDraft(draft, DATE).join(' ')).toMatch(/至少需要一组/)
  })
})
