import type { AppState, PlanDay, PlanTemplate } from '../types'
import { PLANS, PLAN_BY_ID, getPlanDay } from '../data/plans'

export function getCustomPlans(state: Pick<AppState, 'customPlans'> | null | undefined): PlanTemplate[] {
  return state?.customPlans ?? []
}

export function getAllPlans(customPlans: PlanTemplate[] | undefined): PlanTemplate[] {
  return [...PLANS, ...(customPlans ?? [])]
}

export function isBuiltInPlan(planId: string): boolean {
  return Boolean(PLAN_BY_ID[planId])
}

export function getPlanTemplate(planId: string, customPlans: PlanTemplate[] | undefined): PlanTemplate | undefined {
  return PLAN_BY_ID[planId] ?? (customPlans ?? []).find((plan) => plan.id === planId)
}

export function getPlanTemplateOf(state: Pick<AppState, 'customPlans'>, planId: string): PlanTemplate | undefined {
  return getPlanTemplate(planId, state.customPlans)
}

export function findPlanDayInCatalog(
  dayId: string,
  customPlans: PlanTemplate[] | undefined,
): { plan: PlanTemplate; day: PlanDay } | null {
  for (const plan of getAllPlans(customPlans)) {
    const day = getPlanDay(plan, dayId)
    if (day) return { plan, day }
  }
  return null
}
