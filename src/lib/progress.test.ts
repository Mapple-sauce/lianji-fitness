import { describe, expect, it } from 'vitest'
import type { Workout } from '../types'
import { estimateOneRepMax, getExerciseProgress, getExerciseRecords } from './progress'

const stamp = '2026-12-25T10:00:00.000Z'

function workout(id: string, date: string, exercises: Workout['exercises']): Workout {
  return { id, date, bodyParts: [], exercises, createdAt: stamp, updatedAt: stamp }
}

const bench = (sets: { weightKg: number | null; reps: number }[]) => ({ exerciseId: 'barbell-bench-press', sets })

describe('estimateOneRepMax', () => {
  it('returns the weight itself for a single rep', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100)
  })

  it('uses the Epley formula rounded to 0.1 kg', () => {
    expect(estimateOneRepMax(100, 5)).toBe(116.7)
    expect(estimateOneRepMax(60, 10)).toBe(80)
    expect(estimateOneRepMax(40, 8)).toBe(50.7)
  })

  it('returns null for bodyweight, zero, negative or invalid reps', () => {
    expect(estimateOneRepMax(null, 10)).toBeNull()
    expect(estimateOneRepMax(0, 10)).toBeNull()
    expect(estimateOneRepMax(-10, 10)).toBeNull()
    expect(estimateOneRepMax(40, 0)).toBeNull()
    expect(estimateOneRepMax(40, 8.5)).toBeNull()
  })
})

describe('getExerciseProgress', () => {
  const workouts = [
    workout('w1', '2026-12-20', [
      bench([
        { weightKg: 40, reps: 10 },
        { weightKg: 40, reps: 8 },
        { weightKg: null, reps: 12 },
      ]),
    ]),
    workout('w2', '2026-12-20', [bench([{ weightKg: 45, reps: 5 }])]),
    workout('w3', '2026-12-25', [bench([{ weightKg: 40, reps: 12 }])]),
    workout('w4', '2026-12-21', [{ exerciseId: 'pull-up', sets: [{ weightKg: null, reps: 8 }] }]),
  ]

  it('aggregates same-date workouts into one point with max e1RM, weight and reps', () => {
    const points = getExerciseProgress(workouts, 'barbell-bench-press')
    expect(points.map((p) => p.date)).toEqual(['2026-12-20', '2026-12-25'])
    expect(points[0]).toEqual({
      date: '2026-12-20',
      sessions: 2,
      totalSets: 4,
      totalVolume: 945,
      bestWeight: 45,
      bestE1rm: 53.3,
      bestReps: 12,
    })
    expect(points[1]).toEqual({
      date: '2026-12-25',
      sessions: 1,
      totalSets: 1,
      totalVolume: 480,
      bestWeight: 40,
      bestE1rm: 56,
      bestReps: 12,
    })
  })

  it('returns [] for an exercise with no history', () => {
    expect(getExerciseProgress(workouts, 'barbell-squat')).toEqual([])
  })

  it('keeps bodyweight-only exercises in progress with no 1RM estimate', () => {
    const points = getExerciseProgress(workouts, 'pull-up')
    expect(points).toHaveLength(1)
    expect(points[0].bestE1rm).toBeNull()
    expect(points[0].bestWeight).toBeNull()
    expect(points[0].bestReps).toBe(8)
    expect(points[0].totalVolume).toBe(0)
  })
})

describe('getExerciseRecords', () => {
  const workouts = [
    workout('w1', '2026-12-20', [bench([{ weightKg: 40, reps: 10 }])]),
    workout('w2', '2026-12-25', [
      bench([{ weightKg: 42.5, reps: 8 }]),
      { exerciseId: 'barbell-row', sets: [{ weightKg: 50, reps: 8 }, { weightKg: 50, reps: 8 }] },
    ]),
    workout('w3', '2026-12-26', [{ exerciseId: 'pull-up', sets: [{ weightKg: null, reps: 9 }] }]),
  ]

  it('summarizes each exercise with first/last date, best e1RM and best weight', () => {
    const records = getExerciseRecords(workouts)
    expect(records.map((r) => r.exerciseId)).toEqual(['pull-up', 'barbell-bench-press', 'barbell-row'])
    const benchRecord = records.find((r) => r.exerciseId === 'barbell-bench-press')!
    expect(benchRecord.sessions).toBe(2)
    expect(benchRecord.firstDate).toBe('2026-12-20')
    expect(benchRecord.lastDate).toBe('2026-12-25')
    expect(benchRecord.bestE1rm).toBe(53.8)
    expect(benchRecord.bestE1rmDate).toBe('2026-12-25')
    expect(benchRecord.bestWeight).toBe(42.5)
    expect(benchRecord.bestWeightDate).toBe('2026-12-25')

    const pullUp = records.find((r) => r.exerciseId === 'pull-up')!
    expect(pullUp.bestE1rm).toBeNull()
    expect(pullUp.bestReps).toBe(9)
    expect(pullUp.sessions).toBe(1)
  })

  it('returns [] with no workouts', () => {
    expect(getExerciseRecords([])).toEqual([])
  })
})
