import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { EXERCISE_BY_ID } from './exercises'
import { EXERCISE_GUIDE_CREDITS } from './exerciseGuideCredits'
import { getExerciseGuide } from './exerciseGuides'

const publicDir = fileURLToPath(new URL('../../public/', import.meta.url))

describe('exercise image guides', () => {
  it('has a guide for a broad set of known exercises', () => {
    expect(Object.keys(EXERCISE_GUIDE_CREDITS).length).toBe(59)
    expect(getExerciseGuide('barbell-bench-press')?.steps.length).toBeGreaterThanOrEqual(3)
    expect(getExerciseGuide('machine-chest-press')?.images).toEqual(['exercise-guides/machine-chest-press-1.webp'])
    expect(getExerciseGuide('not-an-exercise')).toBeUndefined()
  })

  it('has complete, non-empty guide text and valid local image files for every credited exercise', () => {
    const referencedImages = new Set<string>()
    for (const [id, credit] of Object.entries(EXERCISE_GUIDE_CREDITS)) {
      expect(EXERCISE_BY_ID[id], id).toBeDefined()
      const guide = getExerciseGuide(id)
      expect(guide, id).toBeDefined()
      if (!guide) continue
      expect(guide.images.length, id).toBe(credit.imageCount)
      expect(guide.steps.length, id).toBeGreaterThanOrEqual(3)
      expect(guide.breathing.length, id).toBeGreaterThan(3)
      expect(guide.mistakes.length, id).toBeGreaterThan(0)
      expect(credit.author.length, id).toBeGreaterThan(1)
      expect(['CC BY-SA 3.0', 'CC BY-SA 4.0']).toContain(credit.license)
      expect(credit.sourceUrl).toContain('wger.de')
      expect(credit.licenseUrl).toContain('creativecommons.org')
      for (const image of guide.images) {
        expect(image).toMatch(/^exercise-guides\/[a-z0-9-]+\.webp$/)
        expect(referencedImages.has(image), image).toBe(false)
        referencedImages.add(image)
        expect(existsSync(publicDir + image), image).toBe(true)
      }
    }
    expect(referencedImages.size).toBe(89)
    expect(existsSync(`${publicDir}exercise-guides/CREDITS.md`)).toBe(true)
  })

  it('covers chest, back, shoulders, legs and abs, not just one body part', () => {
    const parts = new Set(Object.keys(EXERCISE_GUIDE_CREDITS).map((id) => EXERCISE_BY_ID[id].primaryBodyPart))
    for (const part of ['chest', 'back', 'shoulders', 'legs', 'glutes', 'arms', 'core']) {
      expect(parts.has(part as typeof EXERCISE_BY_ID[string]['primaryBodyPart']), part).toBe(true)
    }
  })
})
