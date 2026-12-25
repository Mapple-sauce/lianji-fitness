import { describe, expect, it } from 'vitest'
import type { ActivePlan, AppState, BodyPart, Workout } from '../types'
import { formatShortDate } from './date'
import { getNextPlanDay, getPlanDayForDate, getTodaySuggestion } from './suggestions'

const stamp = '2026-12-21T10:00:00.000Z'

function state(partial: Partial<AppState> = {}): AppState {
  return {
    schemaVersion: 1,
    onboardingDone: true,
    profile: null,
    workouts: [],
    activePlan: null,
    ...partial,
  }
}

const plan: ActivePlan = {
  planId: 'beginner-fullbody',
  startedOn: '2026-12-21',
  weekdayToPlanDay: {
    '1': 'beginner-fullbody-a',
    '3': 'beginner-fullbody-b',
    '5': 'beginner-fullbody-c',
  },
}

function bodyWorkout(id: string, date: string, bodyParts: BodyPart[]): Workout {
  return { id, date, bodyParts, exercises: [], createdAt: stamp, updatedAt: stamp }
}

describe('scheduled plan days', () => {
  it('returns the plan day only on or after startedOn', () => {
    const scheduled = getPlanDayForDate(plan, '2026-12-25')
    expect(scheduled?.plan.id).toBe('beginner-fullbody')
    expect(scheduled?.day.id).toBe('beginner-fullbody-c')

    const beforeStart = { ...plan, startedOn: '2026-12-28' }
    expect(getPlanDayForDate(beforeStart, '2026-12-25')).toBeNull()
    expect(getPlanDayForDate({ ...plan, weekdayToPlanDay: {} }, '2026-12-25')).toBeNull()
    expect(getPlanDayForDate(null, '2026-12-25')).toBeNull()
  })

  it('finds the next scheduled day strictly after a date, across a week boundary', () => {
    const mondayOnly: ActivePlan = {
      planId: 'beginner-fullbody',
      startedOn: '2026-12-01',
      weekdayToPlanDay: { '1': 'beginner-fullbody-a' },
    }
    const next = getNextPlanDay(mondayOnly, '2026-12-27') // Sunday
    expect(next?.date).toBe('2026-12-28')
    expect(next?.day.id).toBe('beginner-fullbody-a')
    expect(getNextPlanDay(mondayOnly, '2026-12-29')?.date).toBe('2027-01-04')
    expect(getNextPlanDay(null, '2026-12-27')).toBeNull()
  })
})

describe('getTodaySuggestion with an active plan', () => {
  it('shows a scheduled plan day and toggles done when a record exists today', () => {
    const base = state({ activePlan: plan })
    const before = getTodaySuggestion(base, '2026-12-25')
    expect(before).toMatchObject({
      kind: 'plan',
      title: '今日计划',
      detail: '新手全身入门 · 全身 C',
      planId: 'beginner-fullbody',
      planDayId: 'beginner-fullbody-c',
      done: false,
    })
    const after = getTodaySuggestion({ ...base, workouts: [bodyWorkout('w', '2026-12-25', ['chest'])] }, '2026-12-25')
    expect(after).toMatchObject({ kind: 'plan', done: true })
  })

  it('shows a rest day with the next scheduled date and plan day', () => {
    const rest = getTodaySuggestion(state({ activePlan: plan }), '2026-12-24')
    expect(rest).toEqual({
      kind: 'rest',
      title: '今天是休息日',
      detail: `下次训练：${formatShortDate('2026-12-25')} · 全身 C`,
      nextDate: '2026-12-25',
      nextDayId: 'beginner-fullbody-c',
    })
  })
})

describe('getTodaySuggestion without a current plan', () => {
  it('gives the empty first-use suggestion with no records', () => {
    expect(getTodaySuggestion(state(), '2026-12-25')).toEqual({
      kind: 'empty',
      title: '还没有训练记录',
      detail: '可以先选一套新手全身计划开始。',
    })
  })

  it('prefers a never-trained core part in CORE_PARTS order', () => {
    const today = '2026-12-25'
    const result = getTodaySuggestion(
      state({ workouts: [bodyWorkout('w', '2026-12-24', ['chest'])] }),
      today,
    )
    expect(result).toEqual({
      kind: 'gap',
      title: '还没练过背',
      detail: '今天可以从背开始。',
      bodyPart: 'back',
      neverTrained: true,
      days: 0,
    })
  })

  it('picks the core part whose last trained date is furthest in the past', () => {
    const workouts = [
      bodyWorkout('chest', '2026-12-25', ['chest']),
      bodyWorkout('back', '2026-12-20', ['back']),
      bodyWorkout('shoulders', '2026-12-22', ['shoulders']),
      bodyWorkout('arms', '2026-12-24', ['arms']),
      bodyWorkout('legs', '2026-12-18', ['legs']),
      bodyWorkout('glutes', '2026-12-23', ['glutes']),
      bodyWorkout('core', '2026-12-21', ['core']),
    ]
    const result = getTodaySuggestion(state({ workouts }), '2026-12-25')
    expect(result).toMatchObject({
      kind: 'gap',
      title: '距上次练腿已 7 天',
      detail: '今天可以练腿。',
      bodyPart: 'legs',
      neverTrained: false,
      days: 7,
    })
  })

  it('suggests rest when all core parts were trained within the last day', () => {
    const allParts: BodyPart[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'core']
    const result = getTodaySuggestion(
      state({ workouts: [bodyWorkout('w', '2026-12-24', allParts)] }),
      '2026-12-25',
    )
    expect(result).toEqual({
      kind: 'dense',
      title: '最近练得比较密',
      detail: '今天建议休息或做轻松活动。',
    })
  })

  it('ignores cardio and full_body only records for the gap rule', () => {
    const result = getTodaySuggestion(
      state({ workouts: [bodyWorkout('w', '2026-12-24', ['cardio', 'full_body'])] }),
      '2026-12-25',
    )
    expect(result.kind).toBe('gap')
    if (result.kind === 'gap') expect(result.bodyPart).toBe('chest')
  })

  it('uses gap/dense rules instead of plan when plan has not started yet', () => {
    const futurePlan = { ...plan, startedOn: '2026-12-28' }
    const result = getTodaySuggestion(
      state({ activePlan: futurePlan, workouts: [bodyWorkout('w', '2026-12-24', ['chest'])] }),
      '2026-12-25',
    )
    expect(result.kind).toBe('gap')
  })
})
