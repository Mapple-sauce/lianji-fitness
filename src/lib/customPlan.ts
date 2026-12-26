import type { BodyPart, Equipment, PlanDay, PlanExercise, PlanTemplate } from '../types'
import { BODY_PART_IDS } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { newId } from './workoutDraft'

export const MAX_CUSTOM_DAYS = 6
export const MIN_CUSTOM_DAYS = 2

export interface CustomPlanDraft {
  id?: string
  name: string
  description: string
  equipment: Equipment
  days: PlanDay[]
}

export function defaultRecommendedWeekdays(dayCount: number): number[] {
  if (dayCount <= 2) return [1, 4]
  if (dayCount === 3) return [1, 3, 5]
  if (dayCount === 4) return [1, 2, 4, 5]
  return [1, 2, 3, 4, 5, 6].slice(0, Math.min(dayCount, MAX_CUSTOM_DAYS))
}

export function createEmptyCustomDay(index: number): PlanDay {
  return { id: `custom-day-${newId()}`, name: `训练日 ${index}`, focusBodyParts: [], exercises: [] }
}

export function createEmptyCustomPlanDraft(): CustomPlanDraft {
  return {
    name: '',
    description: '',
    equipment: 'gym',
    days: [createEmptyCustomDay(1), createEmptyCustomDay(2)],
  }
}

export function planToCustomDraft(plan: PlanTemplate): CustomPlanDraft {
  return {
    id: plan.id,
    name: plan.name,
    description: plan.description,
    equipment: plan.equipment,
    days: plan.days.map((day) => ({
      ...day,
      focusBodyParts: [...day.focusBodyParts],
      exercises: day.exercises.map((exercise) => ({ ...exercise })),
    })),
  }
}

/** Unique primary body parts of the listed exercise targets, in canonical body-part order. */
export function computeFocusBodyParts(exercises: PlanExercise[]): BodyPart[] {
  const found = new Set<BodyPart>()
  for (const target of exercises) {
    const exercise = EXERCISE_BY_ID[target.exerciseId]
    if (exercise) found.add(exercise.primaryBodyPart)
  }
  return BODY_PART_IDS.filter((part) => found.has(part))
}

export function validateCustomPlanDraft(draft: CustomPlanDraft): string[] {
  const errors: string[] = []
  const name = draft.name.trim()
  if (!name) errors.push('请填写计划名称')
  else if (name.length > 40) errors.push('计划名称不能超过 40 个字')
  if (draft.description.length > 240) errors.push('计划简介不能超过 240 个字')
  if (draft.days.length < MIN_CUSTOM_DAYS) errors.push(`自定义计划至少需要 ${MIN_CUSTOM_DAYS} 个训练日`)
  if (draft.days.length > MAX_CUSTOM_DAYS) errors.push(`自定义计划最多 ${MAX_CUSTOM_DAYS} 个训练日`)

  const dayNames = new Set<string>()
  draft.days.forEach((day, dayIndex) => {
    const label = `第 ${dayIndex + 1} 个训练日`
    const dayName = day.name.trim()
    if (!dayName) errors.push(`${label}还没有名字`)
    else if (dayName.length > 30) errors.push(`${label}的名字不能超过 30 个字`)
    else if (dayNames.has(dayName)) errors.push(`训练日名称不能重复：${dayName}`)
    if (dayName) dayNames.add(dayName)

    if (day.exercises.length === 0) errors.push(`${label}至少需要 1 个动作`)
    const exerciseIds = new Set<string>()
    day.exercises.forEach((target, exerciseIndex) => {
      const where = `${label}的第 ${exerciseIndex + 1} 个动作`
      if (!EXERCISE_BY_ID[target.exerciseId]) errors.push(`${where}不存在`)
      if (exerciseIds.has(target.exerciseId)) errors.push(`${where}重复了同一个动作`)
      exerciseIds.add(target.exerciseId)
      if (!Number.isInteger(target.sets) || target.sets < 1 || target.sets > 20) {
        errors.push(`${where}的组数必须是 1–20 的整数`)
      }
      if (!Number.isInteger(target.repMin) || target.repMin < 1 || target.repMin > 50) {
        errors.push(`${where}的次数范围必须是 1–50 的整数`)
      }
      if (!Number.isInteger(target.repMax) || target.repMax < target.repMin || target.repMax > 100) {
        errors.push(`${where}的次数上限必须不小于下限，且不超过 100`)
      }
    })
  })
  return errors
}

export function finalizeCustomPlanDraft(draft: CustomPlanDraft): PlanTemplate {
  const days = draft.days.map((day, index) => ({
    id: day.id || `custom-day-${newId()}`,
    name: day.name.trim() || `训练日 ${index + 1}`,
    focusBodyParts: computeFocusBodyParts(day.exercises),
    exercises: day.exercises.map((target) => ({ ...target })),
  }))
  return {
    id: draft.id ?? `custom-${newId()}`,
    name: draft.name.trim(),
    equipment: draft.equipment,
    daysPerWeek: days.length,
    recommendedWeekdays: defaultRecommendedWeekdays(days.length),
    description: draft.description.trim() || '我的自定义训练计划。',
    days,
  }
}

/** Make a fresh, editable custom copy of any plan (built-in or custom). */
export function duplicatePlanForEditing(plan: PlanTemplate): PlanTemplate {
  const draft = planToCustomDraft(plan)
  draft.id = undefined
  draft.name = `${plan.name} · 副本`.slice(0, 40)
  draft.days = draft.days.map((day) => ({
    ...day,
    id: `custom-day-${newId()}`,
    exercises: day.exercises.map((target) => ({ ...target })),
  }))
  return finalizeCustomPlanDraft(draft)
}

/** Used by storage validation for imported/saved custom plans. */
export function validateCustomPlanTemplate(plan: PlanTemplate): string[] {
  const errors = validateCustomPlanDraft(plan)
  plan.days.forEach((day, index) => {
    const actual = new Set(day.focusBodyParts)
    const expected = computeFocusBodyParts(day.exercises)
    if (actual.size !== expected.length || expected.some((part) => !actual.has(part))) {
      errors.push(`第 ${index + 1} 个训练日的部位重点与动作不一致`)
    }
    if (day.focusBodyParts.length !== actual.size) errors.push(`第 ${index + 1} 个训练日的部位重点重复`)
  })
  if (plan.daysPerWeek !== plan.days.length) errors.push('daysPerWeek 必须等于训练日数量')
  if (plan.recommendedWeekdays.length !== plan.days.length) errors.push('推荐训练日数量必须等于训练日数量')
  if (new Set(plan.recommendedWeekdays).size !== plan.recommendedWeekdays.length) errors.push('推荐训练日不能重复')
  if (plan.recommendedWeekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) errors.push('推荐训练日无效')
  return errors
}
