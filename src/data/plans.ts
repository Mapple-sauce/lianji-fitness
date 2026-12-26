import type { PlanDay, PlanExercise, PlanTemplate, WorkoutSet } from '../types'

/**
 * Five built-in plan templates, v1.
 * Weekday numbers: 0 = Sunday, 1 = Monday … 6 = Saturday.
 */
export const PLANS: PlanTemplate[] = [
  {
    id: 'beginner-fullbody',
    name: '新手全身入门',
    equipment: 'gym',
    daysPerWeek: 3,
    recommendedWeekdays: [1, 3, 5],
    description: '刚开始训练时的第一套计划。每周三天、隔天休息，把全身基础动作练熟。',
    days: [
      {
        id: 'beginner-fullbody-a',
        name: '全身 A',
        focusBodyParts: ['legs', 'chest', 'back', 'shoulders', 'core'],
        exercises: [
          { exerciseId: 'goblet-squat', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'barbell-bench-press', sets: 3, repMin: 8, repMax: 10 },
          { exerciseId: 'seated-cable-row', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-shoulder-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'crunch', sets: 3, repMin: 12, repMax: 15 },
        ],
      },
      {
        id: 'beginner-fullbody-b',
        name: '全身 B',
        focusBodyParts: ['glutes', 'chest', 'back', 'shoulders', 'core'],
        exercises: [
          { exerciseId: 'dumbbell-romanian-deadlift', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'incline-dumbbell-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'lat-pulldown', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'lateral-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'dead-bug', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'beginner-fullbody-c',
        name: '全身 C',
        focusBodyParts: ['legs', 'chest', 'back', 'arms'],
        exercises: [
          { exerciseId: 'leg-press', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-bench-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'one-arm-dumbbell-row', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-curl', sets: 2, repMin: 10, repMax: 12 },
          { exerciseId: 'triceps-pushdown', sets: 2, repMin: 10, repMax: 12 },
        ],
      },
    ],
  },
  {
    id: 'upper-lower',
    name: '上下肢分化',
    equipment: 'gym',
    daysPerWeek: 4,
    recommendedWeekdays: [1, 2, 4, 5],
    description: '上肢、下肢交替练，每周四天。适合已经熟悉基础动作、想把训练量再往上加的人。',
    days: [
      {
        id: 'upper-lower-upper-a',
        name: '上肢 A',
        focusBodyParts: ['chest', 'back', 'shoulders', 'arms'],
        exercises: [
          { exerciseId: 'barbell-bench-press', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'barbell-row', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'dumbbell-shoulder-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'lat-pulldown', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-curl', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'triceps-pushdown', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'upper-lower-lower-a',
        name: '下肢 A',
        focusBodyParts: ['legs', 'glutes', 'core'],
        exercises: [
          { exerciseId: 'barbell-squat', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'hip-thrust', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'leg-curl', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'calf-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'crunch', sets: 3, repMin: 12, repMax: 15 },
        ],
      },
      {
        id: 'upper-lower-upper-b',
        name: '上肢 B',
        focusBodyParts: ['chest', 'back', 'shoulders', 'arms'],
        exercises: [
          { exerciseId: 'incline-dumbbell-press', sets: 4, repMin: 8, repMax: 12 },
          { exerciseId: 'seated-cable-row', sets: 4, repMin: 8, repMax: 12 },
          { exerciseId: 'lateral-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'pull-up', sets: 3, repMin: 6, repMax: 10 },
          { exerciseId: 'hammer-curl', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-overhead-triceps-extension', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'upper-lower-lower-b',
        name: '下肢 B',
        focusBodyParts: ['legs', 'glutes', 'core'],
        exercises: [
          { exerciseId: 'leg-press', sets: 4, repMin: 8, repMax: 12 },
          { exerciseId: 'barbell-romanian-deadlift', sets: 4, repMin: 8, repMax: 10 },
          { exerciseId: 'leg-extension', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'calf-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'hanging-leg-raise', sets: 3, repMin: 8, repMax: 12 },
        ],
      },
    ],
  },
  {
    id: 'push-pull-legs',
    name: '三分化 · 推/拉/腿',
    equipment: 'gym',
    daysPerWeek: 3,
    recommendedWeekdays: [1, 3, 5],
    description: '主流三分化：推日练胸、肩和三头，拉日练背、二头和肩后束，腿日练腿、臀和核心。每周三天，隔天休息。',
    days: [
      {
        id: 'ppl-push-a',
        name: '推日 A',
        focusBodyParts: ['chest', 'shoulders', 'arms'],
        exercises: [
          { exerciseId: 'barbell-bench-press', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'dumbbell-shoulder-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'incline-dumbbell-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'lateral-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'triceps-pushdown', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'ppl-pull-a',
        name: '拉日 A',
        focusBodyParts: ['back', 'arms'],
        exercises: [
          { exerciseId: 'barbell-row', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'lat-pulldown', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'seated-cable-row', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'face-pull', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'dumbbell-curl', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'ppl-legs-a',
        name: '腿日 A',
        focusBodyParts: ['legs', 'glutes', 'core'],
        exercises: [
          { exerciseId: 'barbell-squat', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'barbell-romanian-deadlift', sets: 3, repMin: 8, repMax: 10 },
          { exerciseId: 'leg-press', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'leg-curl', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'calf-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'crunch', sets: 3, repMin: 12, repMax: 15 },
        ],
      },
    ],
  },
  {
    id: 'three-split',
    name: '三分化 · 胸背 / 肩臂 / 腿',
    equipment: 'gym',
    daysPerWeek: 3,
    recommendedWeekdays: [1, 3, 5],
    description: '三分化的另一套主流排法：胸背 / 肩臂 / 腿。每块主要肌群每周练一次，手臂和肩单独一天。每周三天，隔天休息。',
    days: [
      {
        id: 'three-split-chest-back',
        name: '胸背日',
        focusBodyParts: ['chest', 'back'],
        exercises: [
          { exerciseId: 'barbell-bench-press', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'barbell-row', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'incline-dumbbell-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'lat-pulldown', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'pec-deck', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'straight-arm-pulldown', sets: 3, repMin: 12, repMax: 15 },
        ],
      },
      {
        id: 'three-split-shoulders-arms',
        name: '肩臂日',
        focusBodyParts: ['shoulders', 'arms'],
        exercises: [
          { exerciseId: 'dumbbell-shoulder-press', sets: 4, repMin: 8, repMax: 12 },
          { exerciseId: 'lateral-raise', sets: 4, repMin: 12, repMax: 15 },
          { exerciseId: 'rear-delt-fly', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'dumbbell-curl', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'triceps-pushdown', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'overhead-triceps-extension', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'three-split-legs',
        name: '腿日',
        focusBodyParts: ['legs', 'glutes', 'core'],
        exercises: [
          { exerciseId: 'barbell-squat', sets: 4, repMin: 6, repMax: 10 },
          { exerciseId: 'barbell-romanian-deadlift', sets: 3, repMin: 8, repMax: 10 },
          { exerciseId: 'leg-press', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'leg-curl', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'calf-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'hanging-leg-raise', sets: 3, repMin: 8, repMax: 12 },
        ],
      },
    ],
  },
  {
    id: 'home-dumbbell',
    name: '居家哑铃',
    equipment: 'dumbbells',
    daysPerWeek: 3,
    recommendedWeekdays: [1, 3, 5],
    description: '只需要一对哑铃和一点空间，在家也能把全身练一遍。整套以哑铃和自重动作为主。',
    days: [
      {
        id: 'home-dumbbell-a',
        name: '全身 A',
        focusBodyParts: ['legs', 'chest', 'back', 'shoulders', 'core'],
        exercises: [
          { exerciseId: 'goblet-squat', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-bench-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'one-arm-dumbbell-row', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-shoulder-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'dead-bug', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'home-dumbbell-b',
        name: '全身 B',
        focusBodyParts: ['legs', 'chest', 'arms', 'shoulders', 'core'],
        exercises: [
          { exerciseId: 'dumbbell-lunge', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'incline-dumbbell-press', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'hammer-curl', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'lateral-raise', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'russian-twist', sets: 3, repMin: 10, repMax: 12 },
        ],
      },
      {
        id: 'home-dumbbell-c',
        name: '全身 C',
        focusBodyParts: ['glutes', 'chest', 'back', 'arms'],
        exercises: [
          { exerciseId: 'dumbbell-romanian-deadlift', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'push-up', sets: 3, repMin: 8, repMax: 15 },
          { exerciseId: 'one-arm-dumbbell-row', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'dumbbell-overhead-triceps-extension', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'glute-bridge', sets: 3, repMin: 12, repMax: 15 },
        ],
      },
    ],
  },
  {
    id: 'bodyweight-basic',
    name: '自重入门',
    equipment: 'bodyweight',
    daysPerWeek: 3,
    recommendedWeekdays: [1, 3, 5],
    description: '不需要器械，在家就能开始。先学会控制动作，再慢慢增加次数。',
    days: [
      {
        id: 'bodyweight-basic-a',
        name: '全身 A',
        focusBodyParts: ['legs', 'chest', 'glutes', 'core', 'cardio'],
        exercises: [
          { exerciseId: 'bodyweight-squat', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'incline-push-up', sets: 3, repMin: 8, repMax: 12 },
          { exerciseId: 'glute-bridge', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'dead-bug', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'jumping-jacks', sets: 3, repMin: 20, repMax: 30 },
        ],
      },
      {
        id: 'bodyweight-basic-b',
        name: '全身 B',
        focusBodyParts: ['legs', 'chest', 'shoulders', 'core'],
        exercises: [
          { exerciseId: 'bodyweight-lunge', sets: 3, repMin: 10, repMax: 12 },
          { exerciseId: 'push-up', sets: 3, repMin: 6, repMax: 12 },
          { exerciseId: 'pike-push-up', sets: 3, repMin: 6, repMax: 10 },
          { exerciseId: 'mountain-climber', sets: 3, repMin: 20, repMax: 30 },
          { exerciseId: 'crunch', sets: 3, repMin: 12, repMax: 15 },
        ],
      },
      {
        id: 'bodyweight-basic-c',
        name: '全身 C',
        focusBodyParts: ['legs', 'chest', 'glutes', 'core', 'full_body'],
        exercises: [
          { exerciseId: 'bodyweight-squat', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'incline-push-up', sets: 3, repMin: 10, repMax: 15 },
          { exerciseId: 'glute-kickback', sets: 3, repMin: 12, repMax: 15 },
          { exerciseId: 'russian-twist', sets: 3, repMin: 12, repMax: 16 },
          { exerciseId: 'burpee', sets: 3, repMin: 6, repMax: 10 },
        ],
      },
    ],
  },
]

export const PLAN_BY_ID: Record<string, PlanTemplate> = Object.fromEntries(
  PLANS.map((plan) => [plan.id, plan]),
)

export function getPlanDay(plan: PlanTemplate, dayId: string): PlanDay | undefined {
  return plan.days.find((day) => day.id === dayId)
}

export function getPlanExercise(day: PlanDay, exerciseId: string): PlanExercise | undefined {
  return day.exercises.find((exercise) => exercise.exerciseId === exerciseId)
}

function formatWeight(weight: number): string {
  return Number.isInteger(weight) ? String(weight) : String(Number(weight.toFixed(2)))
}

/** Short display of the most recent performance for an exercise. */
export function lastPerformanceSummary(sets: WorkoutSet[]): string {
  if (sets.length === 0) return '暂无记录'
  if (sets.every((set) => set.weightKg === null)) {
    return `自重 × ${sets.map((set) => set.reps).join('、')}`
  }
  const firstWeight = sets[0].weightKg
  if (firstWeight !== null && sets.every((set) => set.weightKg === firstWeight)) {
    return `${formatWeight(firstWeight)}kg × ${sets.map((set) => set.reps).join('、')}`
  }
  return sets
    .map((set) => `${set.weightKg === null ? '自重' : `${formatWeight(set.weightKg)}kg`} × ${set.reps}`)
    .join(' · ')
}
