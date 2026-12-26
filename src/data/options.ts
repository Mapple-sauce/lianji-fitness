import type { Equipment, Experience, Goal, Profile } from '../types'

export const GOAL_OPTIONS: { value: Goal; label: string; hint: string }[] = [
  { value: 'muscle', label: '增肌', hint: '增加肌肉围度' },
  { value: 'fat_loss', label: '减脂', hint: '降低体脂' },
  { value: 'strength', label: '力量', hint: '提升力量表现' },
  { value: 'health', label: '保持健康', hint: '规律运动、更有精神' },
]

export const EXPERIENCE_OPTIONS: { value: Experience; label: string; hint: string }[] = [
  { value: 'new', label: '刚开始', hint: '规律训练不到 6 个月' },
  { value: 'experienced', label: '练过一阵', hint: '已经规律训练 6 个月以上' },
]

export const DAYS_OPTIONS: { value: number; label: string }[] = [
  { value: 2, label: '2 天' },
  { value: 3, label: '3 天' },
  { value: 4, label: '4 天' },
  { value: 5, label: '5 天以上' },
]

export const EQUIPMENT_OPTIONS: { value: Equipment; label: string; hint: string }[] = [
  { value: 'gym', label: '健身房', hint: '器械齐全' },
  { value: 'dumbbells', label: '居家哑铃', hint: '有一对哑铃' },
  { value: 'bodyweight', label: '徒手', hint: '不用器械' },
]

export const GOAL_LABEL: Record<Goal, string> = Object.fromEntries(
  GOAL_OPTIONS.map((option) => [option.value, option.label]),
) as Record<Goal, string>

export const EXPERIENCE_LABEL: Record<Experience, string> = Object.fromEntries(
  EXPERIENCE_OPTIONS.map((option) => [option.value, option.label]),
) as Record<Experience, string>

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  gym: '健身房',
  dumbbells: '居家哑铃',
  bodyweight: '徒手 / 自重',
}

export const EXERCISE_EQUIPMENT_LABEL: Record<string, string> = {
  barbell: '杠铃',
  dumbbell: '哑铃',
  machine: '器械 / 绳索',
  bodyweight: '自重',
  other: '其他',
}

export const DEFAULT_PROFILE: Profile = {
  goal: 'health',
  experience: 'new',
  daysPerWeek: 3,
  equipment: 'bodyweight',
}
