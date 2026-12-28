import { describe, expect, it } from 'vitest'
import { BODY_PARTS, BODY_PART_IDS, CORE_PARTS } from './bodyParts'
import { EXERCISES, EXERCISE_BY_ID } from './exercises'
import { PLANS, PLAN_BY_ID, getPlanDay, lastPerformanceSummary } from './plans'

const EXPECTED_PLAN_IDS = [
  'beginner-fullbody',
  'upper-lower',
  'push-pull-legs',
  'three-split',
  'home-dumbbell',
  'bodyweight-basic',
]

describe('body parts', () => {
  it('has exactly the nine design body parts with unique ids', () => {
    expect(BODY_PARTS).toHaveLength(9)
    expect(new Set(BODY_PART_IDS).size).toBe(9)
    expect(BODY_PARTS.map((p) => p.label)).toEqual(['胸', '背', '肩', '手臂', '腿', '臀', '腹', '有氧', '全身'])
    expect(CORE_PARTS).toEqual(['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'core'])
  })
})

describe('exercise library', () => {
  it('has at least 30 well-formed exercises with unique ids', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(30)
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const exercise of EXERCISES) {
      expect(BODY_PART_IDS).toContain(exercise.primaryBodyPart)
      expect(exercise.name.length).toBeGreaterThan(1)
      expect(exercise.cue.length).toBeGreaterThan(3)
      expect(EXERCISE_BY_ID[exercise.id]).toBe(exercise)
    }
  })

  it('covers every body part with at least one exercise', () => {
    for (const part of BODY_PART_IDS) {
      expect(EXERCISES.some((e) => e.primaryBodyPart === part)).toBe(true)
    }
  })

  it('includes the common gym options collected for chest, shoulders, legs and abs', () => {
    const expected = [
      ['machine-chest-press', '坐姿推胸', 'chest'],
      ['dumbbell-fly', '哑铃飞鸟', 'chest'],
      ['dumbbell-front-raise', '哑铃前平举', 'shoulders'],
      ['cable-lateral-raise', '绳索侧平举', 'shoulders'],
      ['reverse-pec-deck', '反向蝴蝶机', 'shoulders'],
      ['hack-squat', '哈克深蹲', 'legs'],
      ['seated-leg-curl', '坐姿腿弯举', 'legs'],
      ['plank', '平板支撑', 'core'],
      ['lying-leg-raise', '仰卧举腿', 'core'],
      ['reverse-crunch', '反向卷腹', 'core'],
      ['side-plank', '侧平板支撑', 'core'],
      ['ab-wheel', '健腹轮', 'core'],
    ] as const
    for (const [id, name, part] of expected) {
      expect(EXERCISE_BY_ID[id], id).toMatchObject({ name, primaryBodyPart: part })
    }
  })

  it('has a useful number of choices for the four main parts the user asked about', () => {
    for (const part of ['chest', 'shoulders', 'legs', 'core'] as const) {
      expect(EXERCISES.filter((exercise) => exercise.primaryBodyPart === part).length, part).toBeGreaterThanOrEqual(9)
    }
  })

  it('adds shoulder external rotation and searchable colloquial names', () => {
    expect(EXERCISE_BY_ID['shoulder-external-rotation']).toMatchObject({
      name: '绳索肩外旋',
      primaryBodyPart: 'shoulders',
    })
    expect(EXERCISE_BY_ID['shoulder-external-rotation'].aliases).toContain('肩外扩')
    expect(EXERCISE_BY_ID['lateral-raise'].aliases).toContain('肩外展')
  })
})

describe('plan templates', () => {
  it('has exactly the design templates', () => {
    expect(PLANS).toHaveLength(6)
    expect(PLANS.map((p) => p.id)).toEqual(EXPECTED_PLAN_IDS)
    expect(new Set(PLANS.map((p) => p.name)).size).toBe(6)
    for (const plan of PLANS) expect(PLAN_BY_ID[plan.id]).toBe(plan)
  })

  it('has matching days, weekdays and unique ids for every plan', () => {
    for (const plan of PLANS) {
      expect(plan.days.length).toBe(plan.daysPerWeek)
      expect(plan.recommendedWeekdays.length).toBe(plan.daysPerWeek)
      expect(new Set(plan.recommendedWeekdays).size).toBe(plan.daysPerWeek)
      expect(plan.recommendedWeekdays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)).toBe(true)
      expect(plan.description.length).toBeGreaterThan(5)
      expect(new Set(plan.days.map((d) => d.id)).size).toBe(plan.days.length)
      for (const day of plan.days) {
        expect(getPlanDay(plan, day.id)).toBe(day)
        expect(day.name.length).toBeGreaterThan(0)
        expect(day.exercises.length).toBeGreaterThanOrEqual(4)
        expect(new Set(day.focusBodyParts).size).toBe(day.focusBodyParts.length)
      }
    }
  })

  it('references only existing exercises and valid targets', () => {
    for (const plan of PLANS) {
      for (const day of plan.days) {
        for (const target of day.exercises) {
          expect(EXERCISE_BY_ID[target.exerciseId], `${plan.id}/${day.id}/${target.exerciseId}`).toBeDefined()
          expect(Number.isInteger(target.sets)).toBe(true)
          expect(target.sets).toBeGreaterThanOrEqual(1)
          expect(target.repMin).toBeGreaterThanOrEqual(1)
          expect(target.repMin).toBeLessThanOrEqual(target.repMax)
        }
      }
    }
  })

  it('matches focus body parts to the actual primary muscles of its exercises', () => {
    for (const plan of PLANS) {
      for (const day of plan.days) {
        const actual = new Set(day.exercises.map((t) => EXERCISE_BY_ID[t.exerciseId].primaryBodyPart))
        expect(new Set(day.focusBodyParts)).toEqual(actual)
      }
    }
  })

  it('uses equipment that matches the plan', () => {
    for (const plan of PLANS) {
      const allowed =
        plan.equipment === 'gym'
          ? ['barbell', 'dumbbell', 'machine', 'bodyweight']
          : plan.equipment === 'dumbbells'
            ? ['dumbbell', 'bodyweight']
            : ['bodyweight']
      for (const day of plan.days) {
        for (const target of day.exercises) {
          expect(allowed, `${plan.id}/${day.id}/${target.exerciseId}`).toContain(
            EXERCISE_BY_ID[target.exerciseId].equipment,
          )
        }
      }
    }
  })
})

describe('lastPerformanceSummary', () => {
  it('formats weighted, bodyweight and empty sets for humans', () => {
    expect(lastPerformanceSummary([{ weightKg: 40, reps: 8 }, { weightKg: 40, reps: 8 }, { weightKg: 40, reps: 7 }])).toBe(
      '40kg × 8、8、7',
    )
    expect(lastPerformanceSummary([{ weightKg: null, reps: 10 }, { weightKg: null, reps: 10 }])).toBe('自重 × 10、10')
    expect(lastPerformanceSummary([])).toBe('暂无记录')
  })
})
