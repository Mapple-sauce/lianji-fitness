import type {
  ActivePlan,
  AppState,
  BodyPart,
  Equipment,
  Experience,
  Goal,
  PlanDay,
  PlanExercise,
  PlanTemplate,
  Profile,
  WeekdayKey,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from '../types'
import { BODY_PART_IDS } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { PLAN_BY_ID, getPlanDay } from '../data/plans'
import { isDateKey, todayKey } from './date'
import { validateCustomPlanTemplate } from './customPlan'
import { getPlanTemplate } from './planCatalog'
import { isValidRestSeconds } from './rest'

export const STORAGE_KEY = 'fitness-record:v1'

export function createInitialState(): AppState {
  return {
    schemaVersion: 1,
    onboardingDone: false,
    profile: null,
    workouts: [],
    activePlan: null,
  }
}

export type StateLoadResult =
  | { ok: true; state: AppState }
  | { ok: false; raw: string | null; error: string }

type ReadableStorage = Pick<Storage, 'getItem'>
type WritableStorage = Pick<Storage, 'setItem'>
type RemovableStorage = Pick<Storage, 'removeItem'>

const GOALS: Goal[] = ['muscle', 'fat_loss', 'strength', 'health']
const EXPERIENCES: Experience[] = ['new', 'experienced']
const EQUIPMENT: Equipment[] = ['gym', 'dumbbells', 'bodyweight']
const WEEKDAY_KEYS: WeekdayKey[] = ['0', '1', '2', '3', '4', '5', '6']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(message: string): never {
  throw new Error(message)
}

function isBodyPart(value: unknown): value is BodyPart {
  return typeof value === 'string' && (BODY_PART_IDS as string[]).includes(value)
}

function validateProfile(value: unknown): Profile {
  if (!isRecord(value)) fail('个人情况格式不正确')
  if (!GOALS.includes(value.goal as Goal)) fail('个人情况的目标无效')
  if (!EXPERIENCES.includes(value.experience as Experience)) fail('个人情况的训练经验无效')
  if (!Number.isInteger(value.daysPerWeek) || (value.daysPerWeek as number) < 2 || (value.daysPerWeek as number) > 5) {
    fail('个人情况的每周训练天数必须在 2 到 5 之间')
  }
  if (!EQUIPMENT.includes(value.equipment as Equipment)) fail('个人情况的训练器械无效')
  return {
    goal: value.goal as Goal,
    experience: value.experience as Experience,
    daysPerWeek: value.daysPerWeek as number,
    equipment: value.equipment as Equipment,
  }
}

function validateSet(value: unknown, index: number): WorkoutSet {
  if (!isRecord(value)) fail(`第 ${index + 1} 组的格式不正确`)
  const { weightKg, reps } = value
  if (weightKg !== null && (typeof weightKg !== 'number' || !Number.isFinite(weightKg) || weightKg < 0)) {
    fail(`第 ${index + 1} 组的重量必须为空或非负数字`)
  }
  if (typeof reps !== 'number' || !Number.isInteger(reps) || reps < 1 || reps > 1000) {
    fail(`第 ${index + 1} 组的次数必须是 1 到 1000 的整数`)
  }
  return { weightKg: weightKg as number | null, reps }
}

function validateWorkoutExercise(value: unknown): WorkoutExercise {
  if (!isRecord(value)) fail('动作记录格式不正确')
  if (typeof value.exerciseId !== 'string' || !EXERCISE_BY_ID[value.exerciseId]) {
    fail('动作记录中有不存在的动作')
  }
  if (!Array.isArray(value.sets) || value.sets.length === 0) fail('每个动作至少需要一组')
  if (value.displayName !== undefined) {
    if (typeof value.displayName !== 'string' || value.displayName.length > 40) {
      fail('动作名字必须是不超过 40 个字的文字')
    }
  }
  return {
    exerciseId: value.exerciseId,
    sets: value.sets.map((set, index) => validateSet(set, index)),
    ...(value.displayName !== undefined ? { displayName: value.displayName } : {}),
  }
}

function validateWorkout(value: unknown, today: string): Workout {
  if (!isRecord(value)) fail('训练记录格式不正确')
  if (typeof value.id !== 'string' || value.id.length === 0) fail('训练记录缺少 id')
  if (!isDateKey(value.date)) fail('训练记录的日期无效')
  if (value.date > today) fail('训练记录不能是未来日期')
  if (!Array.isArray(value.bodyParts) || !value.bodyParts.every(isBodyPart)) fail('训练记录的部位无效')
  if (new Set(value.bodyParts).size !== value.bodyParts.length) fail('训练记录的部位不能重复')
  if (!Array.isArray(value.exercises)) fail('训练记录的动作列表格式不正确')
  const exercises = value.exercises.map(validateWorkoutExercise)
  if (value.bodyParts.length === 0 && exercises.length === 0) fail('训练记录至少要有一个部位或一个动作')
  if (value.durationMin !== undefined) {
    if (typeof value.durationMin !== 'number' || !Number.isFinite(value.durationMin) || value.durationMin < 0) {
      fail('训练时长必须是非负数字')
    }
  }
  if (value.notes !== undefined && typeof value.notes !== 'string') fail('训练备注必须是文字')
  if (value.planDayId !== undefined && typeof value.planDayId !== 'string') fail('计划日引用无效')
  if (typeof value.createdAt !== 'string' || typeof value.updatedAt !== 'string') fail('训练记录缺少时间')
  return {
    id: value.id,
    date: value.date,
    bodyParts: [...value.bodyParts] as BodyPart[],
    exercises,
    ...(value.durationMin !== undefined ? { durationMin: value.durationMin } : {}),
    ...(value.notes !== undefined ? { notes: value.notes } : {}),
    ...(value.planDayId !== undefined ? { planDayId: value.planDayId } : {}),
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  }
}

function validateCustomPlans(value: unknown): PlanTemplate[] {
  if (!Array.isArray(value)) fail('自定义计划格式不正确')
  const plans: PlanTemplate[] = []
  const ids = new Set<string>()
  for (const raw of value) {
    if (!isRecord(raw)) fail('自定义计划格式不正确')
    if (typeof raw.id !== 'string' || raw.id.length === 0) fail('自定义计划缺少 id')
    if (PLAN_BY_ID[raw.id] || ids.has(raw.id)) fail('自定义计划的 id 与已有计划重复')
    if (typeof raw.name !== 'string' || raw.name.trim().length === 0) fail('自定义计划缺少名称')
    if (typeof raw.description !== 'string') fail('自定义计划的简介格式不正确')
    if (!EQUIPMENT.includes(raw.equipment as Equipment)) fail('自定义计划的器械类型无效')
    if (typeof raw.daysPerWeek !== 'number') fail('自定义计划的每周天数格式不正确')
    if (!Array.isArray(raw.recommendedWeekdays)) fail('自定义计划的推荐训练日格式不正确')
    if (!raw.recommendedWeekdays.every((day) => typeof day === 'number')) fail('自定义计划的推荐训练日格式不正确')
    if (!Array.isArray(raw.days)) fail('自定义计划的训练日格式不正确')
    const days: PlanDay[] = raw.days.map((item) => {
      if (!isRecord(item)) fail('自定义计划的训练日格式不正确')
      if (typeof item.id !== 'string' || item.id.length === 0) fail('自定义计划的训练日缺少 id')
      if (typeof item.name !== 'string') fail('自定义计划的训练日缺少名称')
      if (!Array.isArray(item.focusBodyParts) || !item.focusBodyParts.every(isBodyPart)) {
        fail('自定义计划的训练日部位无效')
      }
      if (!Array.isArray(item.exercises)) fail('自定义计划的训练日动作格式不正确')
      const exercises: PlanExercise[] = item.exercises.map((entry) => {
        if (!isRecord(entry)) fail('自定义计划的动作格式不正确')
        if (
          typeof entry.exerciseId !== 'string' ||
          typeof entry.sets !== 'number' ||
          typeof entry.repMin !== 'number' ||
          typeof entry.repMax !== 'number'
        ) {
          fail('自定义计划的动作数据无效')
        }
        return {
          exerciseId: entry.exerciseId,
          sets: entry.sets,
          repMin: entry.repMin,
          repMax: entry.repMax,
        }
      })
      return {
        id: item.id,
        name: item.name,
        focusBodyParts: [...item.focusBodyParts] as BodyPart[],
        exercises,
      }
    })
    const plan: PlanTemplate = {
      id: raw.id,
      name: raw.name,
      equipment: raw.equipment as Equipment,
      daysPerWeek: raw.daysPerWeek,
      recommendedWeekdays: [...raw.recommendedWeekdays] as number[],
      description: raw.description,
      days,
    }
    const problems = validateCustomPlanTemplate(plan)
    if (problems.length > 0) fail(`自定义计划「${plan.name}」无效：${problems[0]}`)
    const dayIds = new Set<string>()
    for (const day of plan.days) {
      if (dayIds.has(day.id)) fail(`自定义计划「${plan.name}」的训练日 id 重复`)
      dayIds.add(day.id)
    }
    ids.add(plan.id)
    plans.push(plan)
  }
  return plans
}

function validateActivePlan(value: unknown, today: string, customPlans: PlanTemplate[]): ActivePlan {
  if (!isRecord(value)) fail('当前计划格式不正确')
  if (typeof value.planId !== 'string') fail('当前计划无效')
  const plan = getPlanTemplate(value.planId, customPlans)
  if (!plan) fail('当前计划不存在')
  if (!isDateKey(value.startedOn)) fail('当前计划的开始日期无效')
  if (value.startedOn > today) fail('当前计划不能在未来开始')
  if (!isRecord(value.weekdayToPlanDay)) fail('当前计划的训练日安排无效')

  const entries = Object.entries(value.weekdayToPlanDay).filter(([, dayId]) => dayId !== undefined)
  if (entries.length < 2 || entries.length > plan.days.length) {
    fail(`当前计划必须选择 2 到 ${plan.days.length} 个训练日`)
  }
  const weekdayToPlanDay: Partial<Record<WeekdayKey, string>> = {}
  const usedDays = new Set<string>()
  for (const [weekday, dayId] of entries) {
    if (!(WEEKDAY_KEYS as string[]).includes(weekday)) fail('当前计划的星期无效')
    if (typeof dayId !== 'string' || !getPlanDay(plan, dayId)) fail('当前计划的训练日无效')
    if (usedDays.has(dayId)) fail('当前计划的训练日不能重复')
    usedDays.add(dayId)
    weekdayToPlanDay[weekday as WeekdayKey] = dayId
  }
  return { planId: value.planId, startedOn: value.startedOn, weekdayToPlanDay }
}

/**
 * Validate and normalize one whole state object.
 * Extra top-level properties (such as exportedAt in a backup) are ignored.
 */
export function validateState(value: unknown, today: string = todayKey()): AppState {
  if (!isRecord(value)) fail('数据格式不正确：需要一个对象')
  if (value.schemaVersion !== 1) fail('数据版本不受支持（需要 schemaVersion 1）')
  if (typeof value.onboardingDone !== 'boolean') fail('数据格式不正确：onboardingDone 无效')
  // A null or absent profile is the skipped-onboarding state.
  const profile = value.profile === null || value.profile === undefined ? null : validateProfile(value.profile)
  if (!Array.isArray(value.workouts)) fail('数据格式不正确：workouts 不是数组')
  const workouts = value.workouts.map((workout) => validateWorkout(workout, today))
  const customPlans = value.customPlans === undefined ? undefined : validateCustomPlans(value.customPlans)
  if (value.restSeconds !== undefined && !isValidRestSeconds(value.restSeconds)) {
    fail('组间休息时间必须是 15–600 秒的整数')
  }
  const activePlan =
    value.activePlan === null || value.activePlan === undefined
      ? null
      : validateActivePlan(value.activePlan, today, customPlans ?? [])
  return {
    schemaVersion: 1,
    onboardingDone: value.onboardingDone,
    profile,
    workouts,
    activePlan,
    ...(customPlans !== undefined ? { customPlans } : {}),
    ...(value.restSeconds !== undefined ? { restSeconds: value.restSeconds } : {}),
  }
}

/** Read the single localStorage key. Never mutates storage. */
export function loadStoredState(storage: ReadableStorage): StateLoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch (error) {
    return { ok: false, raw: null, error: `无法读取本地存储：${error instanceof Error ? error.message : String(error)}` }
  }
  if (raw === null) return { ok: true, state: createInitialState() }
  try {
    const parsed: unknown = JSON.parse(raw)
    return { ok: true, state: validateState(parsed) }
  } catch (error) {
    return { ok: false, raw, error: error instanceof Error ? error.message : String(error) }
  }
}

export function saveState(storage: WritableStorage, state: AppState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearStoredState(storage: RemovableStorage): void {
  storage.removeItem(STORAGE_KEY)
}

export function exportStateFile(state: AppState, date: string = todayKey()): { filename: string; text: string } {
  return {
    filename: `fitness-backup-${date}.json`,
    text: `${JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2)}\n`,
  }
}

export function parseImportedState(text: string): AppState {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('导入失败：文件不是有效的 JSON')
  }
  return validateState(parsed)
}
