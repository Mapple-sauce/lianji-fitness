import type { ActivePlan, BodyPart, WeekdayKey, Workout, WorkoutExercise } from '../types'
import { BODY_PART_IDS } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { startOfWeek, weekdayOf } from './date'

export interface PeriodSummary {
  workoutCount: number
  trainingDays: number
  totalSets: number
  totalVolume: number
}

function inRange(workouts: Workout[], start: string, end: string): Workout[] {
  return workouts.filter((workout) => workout.date >= start && workout.date <= end)
}

/** Totals for one inclusive date range. */
export function summarizeWorkouts(workouts: Workout[], start: string, end: string): PeriodSummary {
  const selected = inRange(workouts, start, end)
  let totalSets = 0
  let totalVolume = 0
  for (const workout of selected) {
    for (const exercise of workout.exercises) {
      totalSets += exercise.sets.length
      for (const set of exercise.sets) {
        totalVolume += set.reps * (set.weightKg ?? 0)
      }
    }
  }
  return {
    workoutCount: selected.length,
    trainingDays: new Set(selected.map((workout) => workout.date)).size,
    totalSets,
    totalVolume,
  }
}

/** Sum of set counts per primary body part in one inclusive range. */
export function bodyPartSetCounts(workouts: Workout[], start: string, end: string): Record<BodyPart, number> {
  const counts = Object.fromEntries(BODY_PART_IDS.map((part) => [part, 0])) as Record<BodyPart, number>
  for (const workout of inRange(workouts, start, end)) {
    for (const logged of workout.exercises) {
      const exercise = EXERCISE_BY_ID[logged.exerciseId]
      if (!exercise) continue
      counts[exercise.primaryBodyPart] += logged.sets.length
    }
  }
  return counts
}

/** Distinct dates with a workout on a scheduled plan weekday since max(Monday, startedOn). */
export function getWeekProgress(
  workouts: Workout[],
  activePlan: ActivePlan | null,
  today: string,
): { done: number; total: number } {
  if (!activePlan) return { done: 0, total: 0 }
  const total = Object.values(activePlan.weekdayToPlanDay).filter(Boolean).length
  if (total === 0) return { done: 0, total: 0 }
  const weekStart = startOfWeek(today)
  const windowStart = activePlan.startedOn > weekStart ? activePlan.startedOn : weekStart
  if (windowStart > today) return { done: 0, total }
  const doneDates = new Set<string>()
  for (const workout of workouts) {
    if (workout.date < windowStart || workout.date > today) continue
    const weekday = weekdayOf(workout.date)
    if (activePlan.weekdayToPlanDay[String(weekday) as WeekdayKey]) doneDates.add(workout.date)
  }
  return { done: doneDates.size, total }
}

/** Most recent record containing exerciseId strictly before beforeDate. */
export function getLastExerciseEntry(
  workouts: Workout[],
  exerciseId: string,
  beforeDate: string,
): WorkoutExercise | undefined {
  const candidates = workouts
    .filter((workout) => workout.date < beforeDate)
    .slice()
    .sort((a, b) => (a.date === b.date ? b.updatedAt.localeCompare(a.updatedAt) : b.date.localeCompare(a.date)))
  for (const workout of candidates) {
    const found = workout.exercises.find((exercise) => exercise.exerciseId === exerciseId)
    if (found) return found
  }
  return undefined
}

/** Latest date ≤ upTo on which a training record listed this body part. */
export function getLastBodyPartDate(workouts: Workout[], part: BodyPart, upTo: string): string | undefined {
  let latest: string | undefined
  for (const workout of workouts) {
    if (workout.date > upTo) continue
    if (!workout.bodyParts.includes(part)) continue
    if (!latest || workout.date > latest) latest = workout.date
  }
  return latest
}
