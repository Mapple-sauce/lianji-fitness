import { describe, expect, it } from 'vitest'
import type { PlanExercise, PlanTemplate } from '../types'
import {
  computeFocusBodyParts,
  createEmptyCustomPlanDraft,
  duplicatePlanForEditing,
  finalizeCustomPlanDraft,
  planToCustomDraft,
  validateCustomPlanDraft,
  validateCustomPlanTemplate,
} from './customPlan'

const target = (exerciseId: string): PlanExercise => ({ exerciseId, sets: 3, repMin: 8, repMax: 12 })

function validDraft() {
  return {
    name: '我的两日计划',
    description: '  自己排的两天  ',
    equipment: 'gym' as const,
    days: [
      { id: 'd1', name: '推日', focusBodyParts: [], exercises: [target('barbell-bench-press'), target('dumbbell-shoulder-press')] },
      { id: 'd2', name: '拉日', focusBodyParts: [], exercises: [target('barbell-row'), target('pull-up')] },
    ],
  }
}

describe('custom plan draft helpers', () => {
  it('starts with two empty days and validates as incomplete', () => {
    const draft = createEmptyCustomPlanDraft()
    expect(draft.days).toHaveLength(2)
    expect(draft.days.every((day) => day.exercises.length === 0)).toBe(true)
    const errors = validateCustomPlanDraft(draft)
    expect(errors.join(' | ')).toContain('计划名称')
    expect(errors).toContain('第 1 个训练日至少需要 1 个动作')
    expect(errors).toContain('第 2 个训练日至少需要 1 个动作')
  })

  it('computes unique focus body parts in canonical order', () => {
    expect(
      computeFocusBodyParts([
        target('barbell-row'),
        target('barbell-bench-press'),
        target('dumbbell-bench-press'),
        target('crunch'),
      ]),
    ).toEqual(['chest', 'back', 'core'])
  })

  it('finalizes a draft into a PlanTemplate with computed focus, defaults and defaults weekdays', () => {
    const plan = finalizeCustomPlanDraft(validDraft())
    expect(plan.id).toMatch(/^custom-/)
    expect(plan.name).toBe('我的两日计划')
    expect(plan.description).toBe('自己排的两天')
    expect(plan.daysPerWeek).toBe(2)
    expect(plan.recommendedWeekdays).toEqual([1, 4])
    expect(plan.days[0].focusBodyParts).toEqual(['chest', 'shoulders'])
    expect(plan.days[1].focusBodyParts).toEqual(['back'])
    expect(validateCustomPlanTemplate(plan)).toEqual([])
  })

  it('keeps an existing id when editing and round-trips through planToCustomDraft', () => {
    const first = finalizeCustomPlanDraft(validDraft())
    const second = finalizeCustomPlanDraft({ ...planToCustomDraft(first), name: '改了个名字' })
    expect(second.id).toBe(first.id)
    expect(second.name).toBe('改了个名字')
    expect(planToCustomDraft(first)).toMatchObject({ id: first.id, name: first.name, equipment: first.equipment })
  })

  it('rejects empty names, duplicate days, duplicate exercises and bad targets', () => {
    const base = validDraft()
    expect(validateCustomPlanDraft({ ...base, name: '  ' })).toContain('请填写计划名称')

    const duplicateDays = { ...base, days: [{ ...base.days[0] }, { ...base.days[1], name: '推日' }] }
    expect(validateCustomPlanDraft(duplicateDays).join(' ')).toMatch(/不能重复/)

    const emptyDay = { ...base, days: [base.days[0], { ...base.days[1], exercises: [] }] }
    expect(validateCustomPlanDraft(emptyDay).join(' ')).toMatch(/至少需要 1 个动作/)

    const duplicateExercise = {
      ...base,
      days: [{ ...base.days[0], exercises: [target('barbell-bench-press'), target('barbell-bench-press')] }, base.days[1]],
    }
    expect(validateCustomPlanDraft(duplicateExercise).join(' ')).toMatch(/重复了同一个动作/)

    const badTarget = {
      ...base,
      days: [{ ...base.days[0], exercises: [{ exerciseId: 'barbell-bench-press', sets: 0, repMin: 12, repMax: 8 }] }, base.days[1]],
    }
    const messages = validateCustomPlanDraft(badTarget).join(' ')
    expect(messages).toMatch(/组数/)
    expect(messages).toMatch(/次数上限/)
  })

  it('rejects a template whose stored focus body parts no longer match the exercises', () => {
    const plan = finalizeCustomPlanDraft(validDraft()) as PlanTemplate
    plan.days[0].focusBodyParts = ['legs']
    expect(validateCustomPlanTemplate(plan).join(' ')).toMatch(/部位重点/)
  })

  it('duplicates a plan for editing with fresh custom and day ids', () => {
    const source = finalizeCustomPlanDraft(validDraft())
    const copy = duplicatePlanForEditing(source)
    expect(copy.id).not.toBe(source.id)
    expect(copy.id).toMatch(/^custom-/)
    expect(copy.name).toContain('副本')
    expect(copy.days.map((d) => d.id)).not.toEqual(source.days.map((d) => d.id))
    expect(copy.days[0].focusBodyParts).toEqual(source.days[0].focusBodyParts)
    expect(validateCustomPlanTemplate(copy)).toEqual([])
  })
})
