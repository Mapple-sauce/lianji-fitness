import { describe, expect, it } from 'vitest'
import type { ActivePlan, Workout } from '../types'
import {
  bodyPartSetCounts,
  getLastBodyPartDate,
  getLastExerciseEntry,
  getWeekProgress,
  summarizeWorkouts,
} from './stats'

const stamp = '2026-12-21T10:00:00.000Z'

function workout(
  id: string,
  date: string,
  bodyParts: Workout['bodyParts'],
  exercises: Workout['exercises'],
): Workout {
  return { id, date, bodyParts, exercises, createdAt: stamp, updatedAt: stamp }
}

const bench = (...sets: { weightKg: number | null; reps: number }[]) => ({
  exerciseId: 'barbell-bench-press',
  sets,
})

const wChest = workout('w-chest', '2026-12-21', ['chest'], [
  bench({ weightKg: 20, reps: 5 }, { weightKg: null, reps: 10 }, { weightKg: 30, reps: 3 }),
])
const wLegs = workout('w-legs', '2026-12-23', ['legs'], [
  { exerciseId: 'bodyweight-squat', sets: [{ weightKg: null, reps: 10 }, { weightKg: null, reps: 10 }] },
])
const wBack = workout('w-back', '2026-12-27', ['back'], [
  { exerciseId: 'barbell-row', sets: [{ weightKg: 40, reps: 5 }] },
])
const wOutside = workout('w-outside', '2026-12-28', ['back'], [
  { exerciseId: 'barbell-row', sets: [{ weightKg: 50, reps: 5 }] },
])
const all = [wChest, wLegs, wBack, wOutside]

describe('summarizeWorkouts', () => {
  it('sums inclusive ranges and ignores dates outside the range', () => {
    expect(summarizeWorkouts(all, '2026-12-21', '2026-12-27')).toEqual({
      workoutCount: 3,
      trainingDays: 3,
      totalSets: 6,
      totalVolume: 390,
    })
    expect(summarizeWorkouts(all, '2026-12-28', '2026-12-28')).toEqual({
      workoutCount: 1,
      trainingDays: 1,
      totalSets: 1,
      totalVolume: 250,
    })
    expect(summarizeWorkouts(all, '2026-01-01', '2026-01-31')).toEqual({
      workoutCount: 0,
      trainingDays: 0,
      totalSets: 0,
      totalVolume: 0,
    })
  })

  it('counts multiple records on one date as one training day', () => {
    const second = workout('w2', '2026-12-21', ['back'], [
      { exerciseId: 'barbell-row', sets: [{ weightKg: 10, reps: 10 }] },
    ])
    expect(summarizeWorkouts([wChest, second], '2026-12-21', '2026-12-21')).toMatchObject({
      workoutCount: 2,
      trainingDays: 1,
      totalSets: 4,
      totalVolume: 290,
    })
  })

  it('treats a null weight as bodyweight volume of zero', () => {
    expect(summarizeWorkouts([wLegs], '2026-12-23', '2026-12-23').totalVolume).toBe(0)
  })
})

describe('bodyPartSetCounts', () => {
  it('assigns every set to the primary body part of its exercise and keeps all keys', () => {
    const counts = bodyPartSetCounts(all, '2026-12-21', '2026-12-27')
    expect(counts.chest).toBe(3)
    expect(counts.back).toBe(1)
    expect(counts.legs).toBe(2)
    expect(counts.shoulders).toBe(0)
    expect(Object.keys(counts).sort()).toEqual(
      ['arms', 'back', 'cardio', 'chest', 'core', 'full_body', 'glutes', 'legs', 'shoulders'].sort(),
    )
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(6)
  })

  it('skips an unknown exercise ID without throwing', () => {
    const odd = workout('odd', '2026-12-21', ['core'], [
      { exerciseId: 'unknown-exercise', sets: [{ weightKg: 10, reps: 5 }] },
    ])
    expect(Object.values(bodyPartSetCounts([odd], '2026-12-21', '2026-12-21')).every((n) => n === 0)).toBe(true)
  })
})

describe('getWeekProgress', () => {
  const plan: ActivePlan = {
    planId: 'beginner-fullbody',
    startedOn: '2026-12-23',
    weekdayToPlanDay: {
      '1': 'beginner-fullbody-a',
      '3': 'beginner-fullbody-b',
      '5': 'beginner-fullbody-c',
    },
  }
  const workouts = [
    workout('mon-before-start', '2026-12-21', ['chest'], []),
    workout('wed', '2026-12-23', ['back'], []),
    workout('thu-not-scheduled', '2026-12-24', ['arms'], []),
    workout('fri', '2026-12-25', ['chest'], []),
    workout('sat-future', '2026-12-26', ['legs'], []),
  ]

  it('counts distinct dates on scheduled weekdays after max(Monday, startedOn)', () => {
    expect(getWeekProgress(workouts, plan, '2026-12-25')).toEqual({ done: 2, total: 3 })
  })

  it('excludes days before startedOn even if the weekday is scheduled', () => {
    const latePlan = { ...plan, startedOn: '2026-12-25' }
    expect(getWeekProgress(workouts, latePlan, '2026-12-25')).toEqual({ done: 1, total: 3 })
  })

  it('counts a scheduled date with two workouts once and a known workout day without exercise too', () => {
    const dup = workout('fri-2', '2026-12-25', ['arms'], [])
    expect(getWeekProgress([...workouts, dup], plan, '2026-12-25')).toEqual({ done: 2, total: 3 })
  })

  it('handles a missing plan and total based on actually selected weekdays', () => {
    expect(getWeekProgress(workouts, null, '2026-12-25')).toEqual({ done: 0, total: 0 })
    const twoDays = { ...plan, weekdayToPlanDay: { '3': 'beginner-fullbody-b', '5': 'beginner-fullbody-c' } }
    expect(getWeekProgress(workouts, twoDays, '2026-12-25')).toEqual({ done: 2, total: 2 })
  })
})

describe('getLastExerciseEntry', () => {
  const oldBench = workout('old', '2026-12-19', ['chest'], [bench({ weightKg: 30, reps: 8 })])
  const newer = workout('newer', '2026-12-22', ['chest'], [
    bench({ weightKg: 40, reps: 5 }, { weightKg: 40, reps: 5 }),
    { exerciseId: 'crunch', sets: [{ weightKg: null, reps: 12 }] },
  ])

  it('finds the latest entry strictly before the date', () => {
    expect(getLastExerciseEntry([oldBench, newer], 'barbell-bench-press', '2026-12-25')).toBe(
      newer.exercises[0],
    )
    expect(getLastExerciseEntry([oldBench, newer], 'barbell-bench-press', '2026-12-22')).toBe(
      oldBench.exercises[0],
    )
    expect(getLastExerciseEntry([oldBench, newer], 'barbell-bench-press', '2026-12-19')).toBeUndefined()
  })

  it('prefers the newer updatedAt when two workouts share the same date', () => {
    const sameDate = { ...newer, id: 'newer-2', updatedAt: '2026-12-25T11:00:00.000Z' }
    expect(getLastExerciseEntry([newer, sameDate], 'barbell-bench-press', '2026-12-26')).toBe(
      newer.exercises[0],
    )
    expect(getLastExerciseEntry([sameDate, newer], 'barbell-bench-press', '2026-12-26')).toBe(
      newer.exercises[0],
    )
  })

  it('returns undefined when the exercise has never been logged before that date', () => {
    expect(getLastExerciseEntry([oldBench, newer], 'pull-up', '2026-12-25')).toBeUndefined()
  })
})

describe('getLastBodyPartDate', () => {
  it('returns the latest date at or before upTo', () => {
    expect(getLastBodyPartDate(all, 'chest', '2026-12-25')).toBe('2026-12-21')
    expect(getLastBodyPartDate(all, 'back', '2026-12-25')).toBeUndefined()
    expect(getLastBodyPartDate(all, 'back', '2026-12-27')).toBe('2026-12-27')
    expect(getLastBodyPartDate(all, 'shoulders', '2026-12-27')).toBeUndefined()
  })
})
