import type { AppState } from '../types'

export const DEFAULT_REST_SECONDS = 90
export const MIN_REST_SECONDS = 15
export const MAX_REST_SECONDS = 600
export const REST_SECONDS_STEP = 15
export const REST_SECOND_PRESETS = [60, 90, 120, 180] as const

export function isValidRestSeconds(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_REST_SECONDS &&
    value <= MAX_REST_SECONDS
  )
}

/** Older saved states (and old backups) have no setting, so they use the default. */
export function getRestSeconds(state: Pick<AppState, 'restSeconds'> | null | undefined): number {
  const value = state?.restSeconds
  return isValidRestSeconds(value) ? value : DEFAULT_REST_SECONDS
}

export function stepRestSeconds(current: number, delta: number): number {
  const base = isValidRestSeconds(current) ? current : DEFAULT_REST_SECONDS
  return Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, base + delta))
}
