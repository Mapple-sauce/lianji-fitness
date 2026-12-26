import type { Workout, WorkoutSet } from '../types'

export interface ExerciseProgressPoint {
  date: string
  sessions: number
  totalSets: number
  totalVolume: number
  bestWeight: number | null
  bestE1rm: number | null
  bestReps: number
}

export interface ExerciseRecord {
  exerciseId: string
  sessions: number
  firstDate: string
  lastDate: string
  bestE1rm: number | null
  bestE1rmDate: string | null
  bestWeight: number | null
  bestWeightDate: string | null
  bestReps: number
}

/**
 * Epley estimate, rounded to 0.1 kg. It is an estimate for display only,
 * not a 1RM test. Bodyweight (null / 0) and invalid reps return null.
 */
export function estimateOneRepMax(weightKg: number | null, reps: number): number | null {
  if (weightKg === null || !Number.isFinite(weightKg) || weightKg <= 0) return null
  if (!Number.isInteger(reps) || reps < 1) return null
  if (reps === 1) return weightKg
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10
}

function updatePoint(
  point: ExerciseProgressPoint,
  sets: WorkoutSet[],
): ExerciseProgressPoint {
  const next: ExerciseProgressPoint = { ...point }
  next.totalSets += sets.length
  for (const set of sets) {
    next.totalVolume += set.reps * (set.weightKg ?? 0)
    next.bestReps = Math.max(next.bestReps, set.reps)
    if (
      set.weightKg !== null &&
      Number.isFinite(set.weightKg) &&
      set.weightKg > 0 &&
      (next.bestWeight === null || set.weightKg > next.bestWeight)
    ) {
      next.bestWeight = set.weightKg
    }
    const estimate = estimateOneRepMax(set.weightKg, set.reps)
    if (estimate !== null && (next.bestE1rm === null || estimate > next.bestE1rm)) {
      next.bestE1rm = estimate
    }
  }
  return next
}

/**
 * Per-date history of one exercise, ascending by local date.
 * Multiple workouts on the same date are aggregated into one point.
 */
export function getExerciseProgress(workouts: Workout[], exerciseId: string): ExerciseProgressPoint[] {
  const byDate = new Map<string, ExerciseProgressPoint>()
  for (const workout of workouts) {
    const entries = workout.exercises.filter((exercise) => exercise.exerciseId === exerciseId)
    if (entries.length === 0) continue
    const base: ExerciseProgressPoint =
      byDate.get(workout.date) ??
      {
        date: workout.date,
        sessions: 0,
        totalSets: 0,
        totalVolume: 0,
        bestWeight: null,
        bestE1rm: null,
        bestReps: 0,
      }
    let point: ExerciseProgressPoint = { ...base, sessions: base.sessions + 1 }
    for (const entry of entries) {
      point = updatePoint(point, entry.sets)
    }
    byDate.set(workout.date, point)
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/** One summary record per exercise that appears in at least one workout. */
export function getExerciseRecords(workouts: Workout[]): ExerciseRecord[] {
  const ids = new Set<string>()
  for (const workout of workouts) {
    for (const exercise of workout.exercises) ids.add(exercise.exerciseId)
  }
  const records: ExerciseRecord[] = []
  for (const exerciseId of ids) {
    const points = getExerciseProgress(workouts, exerciseId)
    if (points.length === 0) continue
    let bestE1rm: number | null = null
    let bestE1rmDate: string | null = null
    let bestWeight: number | null = null
    let bestWeightDate: string | null = null
    let bestReps = 0
    let sessions = 0
    for (const point of points) {
      sessions += point.sessions
      bestReps = Math.max(bestReps, point.bestReps)
      if (point.bestE1rm !== null && (bestE1rm === null || point.bestE1rm > bestE1rm)) {
        bestE1rm = point.bestE1rm
        bestE1rmDate = point.date
      }
      if (point.bestWeight !== null && (bestWeight === null || point.bestWeight > bestWeight)) {
        bestWeight = point.bestWeight
        bestWeightDate = point.date
      }
    }
    records.push({
      exerciseId,
      sessions,
      firstDate: points[0].date,
      lastDate: points[points.length - 1].date,
      bestE1rm,
      bestE1rmDate,
      bestWeight,
      bestWeightDate,
      bestReps,
    })
  }
  return records.sort((a, b) => b.lastDate.localeCompare(a.lastDate) || a.exerciseId.localeCompare(b.exerciseId))
}
