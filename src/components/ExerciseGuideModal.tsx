import type { CSSProperties } from 'react'
import { BODY_PART_BY_ID } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { getExerciseGuide } from '../data/exerciseGuides'
import { EXERCISE_EQUIPMENT_LABEL } from '../data/options'
import { Modal } from './Modal'

function assetUrl(path: string) {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
  return `${base}${path}`
}

export function ExerciseGuideModal({
  exerciseId,
  displayName,
  onClose,
}: {
  exerciseId: string
  displayName?: string
  onClose: () => void
}) {
  const exercise = EXERCISE_BY_ID[exerciseId]
  const guide = getExerciseGuide(exerciseId)
  if (!exercise || !guide) return null
  const part = BODY_PART_BY_ID[exercise.primaryBodyPart]
  const name = displayName?.trim() || exercise.name

  return (
    <Modal title={`${name} · 动作图解`} onClose={onClose} className="guide-sheet">
      <div className="guide-meta">
        <span
          className="guide-part-badge"
          style={{ '--part-color': part.color } as CSSProperties}
          aria-hidden="true"
        >
          {part.short}
        </span>
        <span>
          {part.label} · {EXERCISE_EQUIPMENT_LABEL[exercise.equipment]}
        </span>
      </div>

      <div className={`guide-images${guide.images.length === 1 ? ' is-single' : ''}`}>
        {guide.images.map((image, index) => (
          <figure className="guide-figure" key={image}>
            <img
              src={assetUrl(image)}
              alt={`${exercise.name}动作示意 ${index + 1}`}
              loading="lazy"
              decoding="async"
            />
            {guide.images.length > 1 && <figcaption>动作示意 {index + 1}</figcaption>}
          </figure>
        ))}
      </div>

      <div className="guide-cue">
        <span className="eyebrow">FORM NOTE / 一句话要点</span>
        <p>{exercise.cue}</p>
      </div>

      <section className="guide-block" aria-label="动作步骤">
        <h3 className="guide-block-title">
          <span className="guide-block-num">01</span>动作步骤
        </h3>
        <ol className="guide-steps">
          {guide.steps.map((step, index) => (
            <li key={step}>
              <span>{index + 1}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="guide-breath">
        <span className="guide-block-num">02</span>
        <div>
          <h3 className="guide-block-title">呼吸节奏</h3>
          <p>{guide.breathing}</p>
        </div>
      </div>

      <section className="guide-block guide-mistakes" aria-label="常见错误">
        <h3 className="guide-block-title">
          <span className="guide-block-num">03</span>尽量避开
        </h3>
        <ul className="guide-mistakes-list">
          {guide.mistakes.map((mistake) => (
            <li key={mistake}>{mistake}</li>
          ))}
        </ul>
      </section>

      {guide.note && <p className="guide-note">{guide.note}</p>}

      <footer className="guide-source">
        <p>
          动作插图：{guide.credit.author} ·{' '}
          <a href={guide.credit.licenseUrl} target="_blank" rel="noreferrer">
            {guide.credit.license}
          </a>{' '}
          ·{' '}
          <a href={guide.credit.sourceUrl} target="_blank" rel="noreferrer">
            wger.de
          </a>
        </p>
        <p>
          动作要点参考{' '}
          <a
            href="https://www.mayoclinic.org/zh-hans/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842"
            target="_blank"
            rel="noreferrer"
          >
            Mayo Clinic 力量训练技巧
          </a>{' '}
          与{' '}
          <a href="https://www.acefitness.org/resources/everyone/exercise-library/" target="_blank" rel="noreferrer">
            ACE Fitness 动作库
          </a>
          ；仅作一般健身参考，如有疼痛或受伤请停止并咨询专业人士。
        </p>
      </footer>
    </Modal>
  )
}
