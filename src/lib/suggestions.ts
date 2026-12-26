import type {
  ActivePlan,
  AppState,
  BodyPart,
  PlanDay,
  PlanTemplate,
  WeekdayKey,
} from '../types'
import { BODY_PART_BY_ID, CORE_PARTS } from '../data/bodyParts'
import { getPlanDay } from '../data/plans'
import { addDays, daysBetween, formatShortDate, weekdayOf } from './date'
import { getPlanTemplate } from './planCatalog'
import { getLastBodyPartDate } from './stats'

export interface PlanDayForDate {
  plan: PlanTemplate
  day: PlanDay
}

export interface NextPlanDay {
  date: string
  day: PlanDay
}

/** The template + plan day scheduled on a local date, only from startedOn onward. */
export function getPlanDayForDate(
  activePlan: ActivePlan | null,
  date: string,
  customPlans: PlanTemplate[] = [],
): PlanDayForDate | null {
  if (!activePlan || date < activePlan.startedOn) return null
  const dayId = activePlan.weekdayToPlanDay[String(weekdayOf(date)) as WeekdayKey]
  if (!dayId) return null
  const plan = getPlanTemplate(activePlan.planId, customPlans)
  if (!plan) return null
  const day = getPlanDay(plan, dayId)
  if (!day) return null
  return { plan, day }
}

/** Nearest scheduled plan day strictly after afterDate (and never before startedOn). */
export function getNextPlanDay(
  activePlan: ActivePlan | null,
  afterDate: string,
  customPlans: PlanTemplate[] = [],
): NextPlanDay | null {
  if (!activePlan) return null
  const from = afterDate < activePlan.startedOn ? addDays(activePlan.startedOn, -1) : afterDate
  for (let offset = 1; offset <= 7; offset += 1) {
    const date = addDays(from, offset)
    const match = getPlanDayForDate(activePlan, date, customPlans)
    if (match) return { date, day: match.day }
  }
  return null
}

export type TodaySuggestion =
  | {
      kind: 'plan'
      title: string
      detail: string
      planId: string
      planDayId: string
      done: boolean
    }
  | {
      kind: 'rest'
      title: string
      detail: string
      nextDate?: string
      nextDayId?: string
    }
  | {
      kind: 'gap'
      title: string
      detail: string
      bodyPart: BodyPart
      neverTrained: boolean
      days: number
    }
  | { kind: 'dense'; title: string; detail: string }
  | { kind: 'empty'; title: string; detail: string }

/**
 * Priority: today's plan → plan rest day → least-recently-trained body part →
 * density warning → first-use empty state. See design §5.4.
 */
export function getTodaySuggestion(state: AppState, today: string): TodaySuggestion {
  const activePlan = state.activePlan
  if (activePlan && today >= activePlan.startedOn) {
    const todayPlan = getPlanDayForDate(activePlan, today, state.customPlans)
    if (todayPlan) {
      return {
        kind: 'plan',
        title: '今日计划',
        detail: `${todayPlan.plan.name} · ${todayPlan.day.name}`,
        planId: todayPlan.plan.id,
        planDayId: todayPlan.day.id,
        done: state.workouts.some((workout) => workout.date === today),
      }
    }
    const next = getNextPlanDay(activePlan, today, state.customPlans)
    return {
      kind: 'rest',
      title: '今天是休息日',
      detail: next ? `下次训练：${formatShortDate(next.date)} · ${next.day.name}` : '当前计划还没有安排训练日',
      nextDate: next?.date,
      nextDayId: next?.day.id,
    }
  }

  if (state.workouts.length > 0) {
    const latest = new Map<BodyPart, string | undefined>()
    for (const part of CORE_PARTS) {
      latest.set(part, getLastBodyPartDate(state.workouts, part, today))
    }
    const neverPart = CORE_PARTS.find((part) => !latest.get(part))
    if (neverPart) {
      const label = BODY_PART_BY_ID[neverPart].label
      return {
        kind: 'gap',
        title: `还没练过${label}`,
        detail: `今天可以从${label}开始。`,
        bodyPart: neverPart,
        neverTrained: true,
        days: 0,
      }
    }
    let bestPart: BodyPart = CORE_PARTS[0]
    let bestDays = -1
    for (const part of CORE_PARTS) {
      const date = latest.get(part)!
      const gap = daysBetween(date, today)
      if (gap > bestDays) {
        bestDays = gap
        bestPart = part
      }
    }
    if (bestDays >= 2) {
      const label = BODY_PART_BY_ID[bestPart].label
      return {
        kind: 'gap',
        title: `距上次练${label}已 ${bestDays} 天`,
        detail: `今天可以练${label}。`,
        bodyPart: bestPart,
        neverTrained: false,
        days: bestDays,
      }
    }
    return { kind: 'dense', title: '最近练得比较密', detail: '今天建议休息或做轻松活动。' }
  }

  return {
    kind: 'empty',
    title: '还没有训练记录',
    detail: '可以先选一套新手全身计划开始。',
  }
}
