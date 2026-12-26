import { describe, expect, it } from 'vitest'
import type { AppState, PlanTemplate } from '../types'
import { finalizeCustomPlanDraft } from './customPlan'
import { todayKey } from './date'
import { validateState } from './storage'

function makePlan(): PlanTemplate {
  return finalizeCustomPlanDraft({
    name: '我的自律计划',
    description: '',
    equipment: 'gym',
    days: [
      {
        id: 'custom-x-day-1',
        name: '推日',
        focusBodyParts: [],
        exercises: [{ exerciseId: 'barbell-bench-press', sets: 3, repMin: 8, repMax: 12 }],
      },
      {
        id: 'custom-x-day-2',
        name: '拉日',
        focusBodyParts: [],
        exercises: [{ exerciseId: 'barbell-row', sets: 3, repMin: 8, repMax: 12 }],
      },
    ],
  })
}

function stateWith(plan: PlanTemplate): AppState {
  return {
    schemaVersion: 1,
    onboardingDone: true,
    profile: null,
    workouts: [],
    activePlan: {
      planId: plan.id,
      startedOn: todayKey(),
      weekdayToPlanDay: { '1': plan.days[0].id, '4': plan.days[1].id },
    },
    customPlans: [plan],
  }
}

describe('customPlans persistence rules', () => {
  it('accepts and normalizes a valid custom plan referenced by activePlan', () => {
    const plan = makePlan()
    const state = stateWith(plan)
    expect(validateState(state)).toEqual(state)
  })

  it('keeps old states without customPlans valid', () => {
    const plan = makePlan()
    const state = stateWith(plan)
    const { customPlans: _unused, ...legacy } = state
    expect(validateState({ ...legacy, activePlan: null })).toEqual({ ...legacy, activePlan: null })
    expect('customPlans' in validateState({ ...legacy, activePlan: null })).toBe(false)
  })

  it('rejects a custom plan whose id collides with a built-in plan', () => {
    const plan = makePlan()
    expect(() => validateState(stateWith({ ...plan, id: 'beginner-fullbody' }))).toThrow(/重复/)
  })

  it('rejects inconsistent focus parts, missing exercises and bad targets', () => {
    const plan = makePlan()
    const badFocus = { ...plan, days: [{ ...plan.days[0], focusBodyParts: [] }, plan.days[1]] }
    expect(() => validateState(stateWith(badFocus))).toThrow(/无效/)
    const noExercise = { ...plan, days: [{ ...plan.days[0], exercises: [] }, plan.days[1]] }
    expect(() => validateState(stateWith(noExercise))).toThrow(/无效/)
    const badTarget = {
      ...plan,
      days: [
        { ...plan.days[0], exercises: [{ exerciseId: 'barbell-bench-press', sets: 0, repMin: 8, repMax: 12 }] },
        plan.days[1],
      ],
    }
    expect(() => validateState(stateWith(badTarget))).toThrow(/无效/)
  })

  it('rejects an active plan whose weekday count is not allowed for the custom plan', () => {
    const state = stateWith(makePlan())
    const bad = { ...state, activePlan: { ...state.activePlan!, weekdayToPlanDay: { '1': state.activePlan!.weekdayToPlanDay['1'] } } }
    expect(() => validateState(bad)).toThrow(/2 到 2/)
  })
})
