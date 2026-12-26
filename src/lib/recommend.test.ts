import { describe, expect, it } from 'vitest'
import type { PlanExercise, Profile, WorkoutExercise } from '../types'
import { PLAN_BY_ID } from '../data/plans'
import { buildWeekdayMap, getProgressionHint, PROGRESSION_HINT, recommendPlan } from './recommend'

function profile(overrides: Partial<Profile> = {}): Profile {
  return { goal: 'muscle', experience: 'new', daysPerWeek: 3, equipment: 'gym', ...overrides }
}

describe('recommendPlan', () => {
  it('recommends bodyweight for no equipment', () => {
    expect(recommendPlan(profile({ equipment: 'bodyweight' })).planId).toBe('bodyweight-basic')
  })

  it('recommends home dumbbell for dumbbell training', () => {
    expect(recommendPlan(profile({ equipment: 'dumbbells' })).planId).toBe('home-dumbbell')
  })

  it('maps gym days 2–3 to beginner full body', () => {
    expect(recommendPlan(profile({ daysPerWeek: 2 })).planId).toBe('beginner-fullbody')
    expect(recommendPlan(profile({ daysPerWeek: 3 })).planId).toBe('beginner-fullbody')
  })

  it('maps gym day 4 to upper/lower and 5+ to push/pull/legs', () => {
    expect(recommendPlan(profile({ daysPerWeek: 4 })).planId).toBe('upper-lower')
    expect(recommendPlan(profile({ daysPerWeek: 5 })).planId).toBe('push-pull-legs')
    expect(recommendPlan(profile({ daysPerWeek: 6 })).planId).toBe('push-pull-legs')
  })

  it('always includes a readable reason', () => {
    for (const equipment of ['gym', 'dumbbells', 'bodyweight'] as const) {
      const result = recommendPlan(profile({ equipment }))
      expect(result.reason.length).toBeGreaterThan(10)
    }
  })
})

describe('getProgressionHint', () => {
  const target: PlanExercise = { exerciseId: 'barbell-bench-press', sets: 3, repMin: 8, repMax: 10 }
  const last = (reps: number[], suffix = ''): WorkoutExercise => ({
    exerciseId: 'barbell-bench-press',
    sets: reps.map((value) => ({ weightKg: 40, reps: value })),
  })

  it('suggests adding weight only when all sets reach the top of the rep range', () => {
    expect(getProgressionHint(last([10, 10, 11]), target)).toBe(PROGRESSION_HINT)
    expect(getProgressionHint(last([10, 10, 10]), target)).toBe(PROGRESSION_HINT)
  })

  it('does not suggest progression when a rep is short or fewer sets were done', () => {
    expect(getProgressionHint(last([10, 9, 10]), target)).toBeNull()
    expect(getProgressionHint(last([10, 10]), target)).toBeNull() // too few sets
    expect(getProgressionHint(last([10, 8, 9]), target)).toBeNull()
  })

  it('returns null with no last performance or no plan target', () => {
    expect(getProgressionHint(undefined, target)).toBeNull()
    expect(getProgressionHint(last([10, 10, 10]), undefined)).toBeNull()
  })
})

describe('buildWeekdayMap', () => {
  const template = PLAN_BY_ID['beginner-fullbody']

  it('maps selected weekdays in Monday-first order to the template days', () => {
    expect(buildWeekdayMap(template, [5, 1, 3])).toEqual({
      '1': 'beginner-fullbody-a',
      '3': 'beginner-fullbody-b',
      '5': 'beginner-fullbody-c',
    })
    expect(buildWeekdayMap(template, [0, 1])).toEqual({
      '1': 'beginner-fullbody-a',
      '0': 'beginner-fullbody-b',
    })
  })

  it('accepts 2 to template.days.length selected weekdays, including fewer than all', () => {
    expect(Object.keys(buildWeekdayMap(template, [2, 4])).sort()).toEqual(['2', '4'])
  })

  it('rejects duplicate, too few, too many or invalid weekdays', () => {
    expect(() => buildWeekdayMap(template, [1])).toThrow(/2 到 3/)
    expect(() => buildWeekdayMap(template, [1, 2, 3, 4])).toThrow(/2 到 3/)
    expect(() => buildWeekdayMap(template, [1, 1, 3])).toThrow(/重复/)
    expect(() => buildWeekdayMap(template, [1, 8])).toThrow(/无效/)
  })
})
