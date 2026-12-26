import type { CSSProperties } from 'react'
import type { PlanTemplate } from '../types'
import { BODY_PART_BY_ID } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { EQUIPMENT_LABEL } from '../data/options'
import { Icon } from './Icon'

export function PlanDetail({
  plan,
  isActive,
  hasActivePlan,
  isCustom = false,
  onBack,
  onActivateClick,
  onEdit,
  onDelete,
  onDuplicate,
}: {
  plan: PlanTemplate
  isActive: boolean
  hasActivePlan: boolean
  isCustom?: boolean
  onBack: () => void
  onActivateClick: () => void
  onEdit?: () => void
  onDelete?: () => void
  onDuplicate?: () => void
}) {
  return (
    <div className="plan-detail page-page">
      <button type="button" className="back-link" onClick={onBack}>
        <Icon name="chevronLeft" size={18} /> 全部计划
      </button>

      <header className="plan-detail-head">
        <p className="eyebrow">PLAN DETAIL / 每周 {plan.daysPerWeek} 天</p>
        <h1 className="page-title plan-detail-title">{plan.name}</h1>
        <p className="plan-detail-desc">{plan.description}</p>
        <div className="detail-meta-row">
          <span className="meta-pill">
            <Icon name="calendar" size={14} /> 每周 {plan.daysPerWeek} 天
          </span>
          <span className="meta-pill">{EQUIPMENT_LABEL[plan.equipment]}</span>
          {isActive && (
            <span className="meta-pill meta-pill-accent">
              <Icon name="check" size={14} /> 当前计划
            </span>
          )}
        </div>
        {(isCustom || onDuplicate) && (
          <div className="custom-plan-tools">
            {isCustom && onEdit && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onEdit}>
                <Icon name="edit" size={15} /> 编辑计划
              </button>
            )}
            {isCustom && onDelete && (
              <button type="button" className="btn btn-danger-ghost btn-sm" onClick={onDelete}>
                <Icon name="trash" size={15} /> 删除计划
              </button>
            )}
            {!isCustom && onDuplicate && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onDuplicate}>
                <Icon name="edit" size={15} /> 复制并编辑这份计划
              </button>
            )}
          </div>
        )}
      </header>

      <div className="plan-days">
        {plan.days.map((day, index) => (
          <section className="card plan-day-card" key={day.id} aria-label={`训练日 ${day.name}`}>
            <header className="plan-day-head">
              <span className="plan-day-number">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h2 className="plan-day-name">{day.name}</h2>
                <div className="plan-day-parts">
                  {day.focusBodyParts.map((partId) => {
                    const part = BODY_PART_BY_ID[partId]
                    return (
                      <span
                        className="mini-part"
                        key={partId}
                        style={{ '--part-color': part.color } as CSSProperties}
                      >
                        {part.label}
                      </span>
                    )
                  })}
                </div>
              </div>
            </header>
            <ol className="plan-exercise-list">
              {day.exercises.map((target) => {
                const exercise = EXERCISE_BY_ID[target.exerciseId]
                return (
                  <li key={target.exerciseId}>
                    <span className="plan-exercise-name">{exercise?.name ?? '未知动作'}</span>
                    <span className="plan-exercise-target">
                      {target.sets} 组 × {target.repMin}–{target.repMax} 次
                    </span>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>

      <div className="plan-detail-action">
        {isActive ? (
          <div className="current-plan-note">
            <Icon name="check" size={17} /> 这就是你现在的计划
          </div>
        ) : (
          <button type="button" className="btn btn-primary btn-block btn-lg" onClick={onActivateClick}>
            {hasActivePlan ? '更换为这个计划' : '设为当前计划'} <Icon name="arrowRight" size={18} />
          </button>
        )}
        <p className="fine-print">计划只是通用建议，身体不适请先咨询专业人士。</p>
      </div>
    </div>
  )
}
