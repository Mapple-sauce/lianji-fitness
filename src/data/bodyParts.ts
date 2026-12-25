import type { BodyPart } from '../types'

export interface BodyPartMeta {
  id: BodyPart
  label: string
  short: string
  color: string
}

/** Order used everywhere for chips, sorting fallbacks and legend. */
export const BODY_PARTS: BodyPartMeta[] = [
  { id: 'chest', label: '胸', short: '胸', color: '#D2502C' },
  { id: 'back', label: '背', short: '背', color: '#2F6E6A' },
  { id: 'shoulders', label: '肩', short: '肩', color: '#B67B20' },
  { id: 'arms', label: '手臂', short: '臂', color: '#6D5AA6' },
  { id: 'legs', label: '腿', short: '腿', color: '#3D7B4E' },
  { id: 'glutes', label: '臀', short: '臀', color: '#B64F71' },
  { id: 'core', label: '核心', short: '核', color: '#836234' },
  { id: 'cardio', label: '有氧', short: '氧', color: '#2C73AE' },
  { id: 'full_body', label: '全身', short: '全', color: '#5B6A5F' },
]

export const BODY_PART_BY_ID = Object.fromEntries(
  BODY_PARTS.map((part) => [part.id, part]),
) as Record<BodyPart, BodyPartMeta>

export const BODY_PART_IDS: BodyPart[] = BODY_PARTS.map((part) => part.id)

/** Muscles considered when picking the least-recently-trained area. */
export const CORE_PARTS: BodyPart[] = ['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'core']
