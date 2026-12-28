export type BodyPart =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'legs'
  | 'glutes'
  | 'core'
  | 'cardio'
  | 'full_body'

export type Goal = 'muscle' | 'fat_loss' | 'strength' | 'health'
export type Experience = 'new' | 'experienced'
export type Equipment = 'gym' | 'dumbbells' | 'bodyweight'

export interface Profile {
  goal: Goal
  experience: Experience
  /** UI options 2 / 3 / 4 / 5; choosing “5+” stores 5. */
  daysPerWeek: number
  equipment: Equipment
}

export interface WorkoutSet {
  weightKg: number | null
  reps: number
}

export interface WorkoutExercise {
  exerciseId: string
  sets: WorkoutSet[]
  /** Optional name shown for this particular log; the library name remains the identity. */
  displayName?: string
}

export interface Workout {
  id: string
  /** Local calendar date, YYYY-MM-DD. */
  date: string
  bodyParts: BodyPart[]
  exercises: WorkoutExercise[]
  durationMin?: number
  notes?: string
  planDayId?: string
  createdAt: string
  updatedAt: string
}

export type WeekdayKey = '0' | '1' | '2' | '3' | '4' | '5' | '6'

export interface ActivePlan {
  planId: string
  /** Local date YYYY-MM-DD when this plan was activated. */
  startedOn: string
  /** 0 = Sunday … 6 = Saturday, matching Date#getDay(). */
  weekdayToPlanDay: Partial<Record<WeekdayKey, string>>
}

export interface AppState {
  schemaVersion: 1
  onboardingDone: boolean
  profile: Profile | null
  workouts: Workout[]
  activePlan: ActivePlan | null
  /** User-created plans; absent in exports made before the v2 plan builder. */
  customPlans?: PlanTemplate[]
  /** Default rest length in seconds; absent means the 90-second default. */
  restSeconds?: number
}

export type ExerciseEquipment = 'barbell' | 'dumbbell' | 'machine' | 'bodyweight' | 'other'

export interface Exercise {
  id: string
  name: string
  primaryBodyPart: BodyPart
  equipment: ExerciseEquipment
  cue: string
  /** Extra search terms (colloquial names, anatomy terms, etc.). */
  aliases?: string[]
}

export interface PlanExercise {
  exerciseId: string
  sets: number
  repMin: number
  repMax: number
}

export interface PlanDay {
  id: string
  name: string
  focusBodyParts: BodyPart[]
  exercises: PlanExercise[]
}

export interface PlanTemplate {
  id: string
  name: string
  equipment: Equipment
  daysPerWeek: number
  /** Weekday numbers, 0 = Sunday … 6 = Saturday. */
  recommendedWeekdays: number[]
  description: string
  days: PlanDay[]
}

export type Tab = 'calendar' | 'plans' | 'stats' | 'me'
