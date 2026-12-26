import type {
  BodyPart,
  PlanDay,
  PlanExercise,
  PlanTemplate,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from '../types'
import { EXERCISE_BY_ID } from '../data/exercises'
import { getPlanDay, getPlanExercise } from '../data/plans'
import { isDateKey } from './date'
import { findPlanDayInCatalog, getPlanTemplate } from './planCatalog'
import { getLastExerciseEntry } from './stats'

export type WorkoutDraft = Workout

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** A blank, valid draft for a local date. */
export function emptyWorkoutDraft(date: string): Workout {
  const now = new Date().toISOString()
  return { id: newId(), date, bodyParts: [], exercises: [], createdAt: now, updatedAt: now }
}

/** Deep copy of a saved workout for editing. */
export function draftFromWorkout(workout: Workout): Workout {
  return {
    ...workout,
    bodyParts: [...workout.bodyParts],
    exercises: workout.exercises.map((exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => ({ weightKg: set.weightKg, reps: set.reps })),
    })),
  }
}

export function findPlanDayById(
  dayId: string,
  customPlans: PlanTemplate[] = [],
): { plan: PlanTemplate; day: PlanDay } | null {
  return findPlanDayInCatalog(dayId, customPlans)
}

export function targetForDraft(
  draft: Workout,
  exerciseId: string,
  customPlans: PlanTemplate[] = [],
): PlanExercise | undefined {
  if (!draft.planDayId) return undefined
  const found = findPlanDayById(draft.planDayId, customPlans)
  if (!found) return undefined
  return getPlanExercise(found.day, exerciseId)
}

/** Sets to start a new exercise: last performance → plan target → 3×10. */
export function buildInitialSets(
  exerciseId: string,
  date: string,
  workouts: Workout[],
  target?: PlanExercise,
): WorkoutSet[] {
  const last = getLastExerciseEntry(workouts, exerciseId, date)
  if (last && last.sets.length > 0) return last.sets.map((set) => ({ weightKg: set.weightKg, reps: set.reps }))
  if (target) {
    return Array.from({ length: target.sets }, () => ({ weightKg: null, reps: target.repMin }))
  }
  return Array.from({ length: 3 }, () => ({ weightKg: null, reps: 10 }))
}

/** Build a new record with today's plan day already filled in. */
export function setFromPlan(
  planId: string,
  planDayId: string,
  date: string,
  workouts: Workout[],
  customPlans: PlanTemplate[] = [],
): Workout {
  const plan = getPlanTemplate(planId, customPlans)
  if (!plan) throw new Error('计划不存在')
  const day = getPlanDay(plan, planDayId)
  if (!day) throw new Error('计划日不存在')
  const draft = emptyWorkoutDraft(date)
  draft.planDayId = day.id
  draft.bodyParts = [...new Set(day.focusBodyParts)]
  draft.exercises = day.exercises.map((target) => ({
    exerciseId: target.exerciseId,
    sets: buildInitialSets(target.exerciseId, date, workouts, target),
  }))
  return draft
}

/** Add an exercise to a draft, auto-selecting its primary body part. */
export function draftWithExercise(
  draft: Workout,
  exerciseId: string,
  workouts: Workout[],
  customPlans: PlanTemplate[] = [],
): Workout {
  const exercise = EXERCISE_BY_ID[exerciseId]
  if (!exercise) throw new Error('动作不存在')
  if (draft.exercises.some((entry) => entry.exerciseId === exerciseId)) return draft
  const target = targetForDraft(draft, exerciseId, customPlans)
  const nextExercises: WorkoutExercise[] = [
    ...draft.exercises,
    { exerciseId, sets: buildInitialSets(exerciseId, draft.date, workouts, target) },
  ]
  const bodyParts: BodyPart[] = draft.bodyParts.includes(exercise.primaryBodyPart)
    ? [...draft.bodyParts]
    : [...draft.bodyParts, exercise.primaryBodyPart]
  return { ...draft, bodyParts, exercises: nextExercises }
}

/** User-facing validation rules; an empty array means saveable. */
export function validateWorkoutDraft(draft: Workout, today: string): string[] {
  const errors: string[] = []
  if (!isDateKey(draft.date)) errors.push('训练日期无效')
  else if (draft.date > today) errors.push('训练日期不能晚于今天')

  if (draft.bodyParts.length === 0 && draft.exercises.length === 0) {
    errors.push('请至少选择一个部位，或添加一个动作')
  }

  for (const entry of draft.exercises) {
    if (!EXERCISE_BY_ID[entry.exerciseId]) errors.push('动作记录中有不存在的动作')
    if (entry.displayName !== undefined && (typeof entry.displayName !== 'string' || entry.displayName.length > 40)) {
      errors.push('动作名字必须是不超过 40 个字的文字')
    }
    if (entry.sets.length === 0) errors.push('每个动作至少需要一组')
    for (const [index, set] of entry.sets.entries()) {
      if (!Number.isInteger(set.reps) || set.reps < 1 || set.reps > 1000) {
        errors.push(`第 ${index + 1} 组的次数必须是大于 0 的整数`)
      }
      if (set.weightKg !== null && (!Number.isFinite(set.weightKg) || set.weightKg < 0)) {
        errors.push(`第 ${index + 1} 组的重量必须为空或非负数字`)
      }
    }
  }

  if (draft.durationMin !== undefined && (!Number.isFinite(draft.durationMin) || draft.durationMin < 0)) {
    errors.push('训练时长必须是非负数字')
  }
  return errors
}
