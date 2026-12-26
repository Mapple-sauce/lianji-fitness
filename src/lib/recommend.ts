import type { PlanExercise, PlanTemplate, Profile, WeekdayKey, WorkoutExercise } from '../types'

export interface PlanRecommendation {
  planId: string
  reason: string
}

/**
 * Very small, explainable rule table from design §5.3.
 * daysPerWeek is the user's available time, not a promise that the plan uses every day.
 */
export function recommendPlan(profile: Profile): PlanRecommendation {
  if (profile.equipment === 'bodyweight') {
    return {
      planId: 'bodyweight-basic',
      reason: '你选择在家徒手训练，先从自重入门开始，不用器械也能把全身练到。',
    }
  }
  if (profile.equipment === 'dumbbells') {
    return {
      planId: 'home-dumbbell',
      reason: '你有哑铃，居家哑铃全身计划适合你，每周安排三天，其他日子好好恢复。',
    }
  }
  if (profile.daysPerWeek <= 3) {
    return {
      planId: 'beginner-fullbody',
      reason: `你在健身房训练、每周能练 ${profile.daysPerWeek} 天左右，先用新手全身计划打好基础。`,
    }
  }
  if (profile.daysPerWeek === 4) {
    return {
      planId: 'upper-lower',
      reason: '你每周能练 4 天，上下肢分化能让每个部位都练到，节奏也更好安排。',
    }
  }
  return {
    planId: 'push-pull-legs',
    reason: '你每周能练 5 天或更多，先从每周 3 天的推拉腿开始；剩下的时间用来恢复。',
  }
}

export const PROGRESSION_HINT = '上次已达标，下次可尝试 +2.5 kg，或保持重量加 1 次。'

/** Show a small hint only when the last performance reached the plan target ceiling. */
export function getProgressionHint(
  last: WorkoutExercise | undefined,
  target: PlanExercise | undefined,
): string | null {
  if (!last || !target) return null
  if (last.sets.length < target.sets) return null
  if (!last.sets.every((set) => set.reps >= target.repMax)) return null
  return PROGRESSION_HINT
}

/** Monday-first ordering used when mapping selected weekdays to plan days. */
export const WEEKDAY_PICKER_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

/**
 * Build the weekday → plan-day map for activating a template.
 * A user may pick 2 up to template.days.length weekdays; the i-th selected
 * weekday (Monday-first) maps to the i-th day of the template.
 */
export function buildWeekdayMap(
  template: PlanTemplate,
  selectedWeekdays: number[],
): Partial<Record<WeekdayKey, string>> {
  const unique = [...new Set(selectedWeekdays)]
  if (unique.length !== selectedWeekdays.length) throw new Error('训练日不能重复')
  if (unique.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) throw new Error('训练日无效')
  if (unique.length < 2 || unique.length > template.days.length) {
    throw new Error(`请选择 2 到 ${template.days.length} 个训练日`)
  }
  const ordered = WEEKDAY_PICKER_ORDER.filter((weekday) => unique.includes(weekday))
  const map: Partial<Record<WeekdayKey, string>> = {}
  ordered.forEach((weekday, index) => {
    map[String(weekday) as WeekdayKey] = template.days[index].id
  })
  return map
}
