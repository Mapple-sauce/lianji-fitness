import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import type { Equipment, PlanDay, PlanExercise, PlanTemplate } from '../types'
import { BODY_PART_BY_ID } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { EQUIPMENT_OPTIONS } from '../data/options'
import {
  MAX_CUSTOM_DAYS,
  MIN_CUSTOM_DAYS,
  computeFocusBodyParts,
  createEmptyCustomDay,
  createEmptyCustomPlanDraft,
  finalizeCustomPlanDraft,
  planToCustomDraft,
  validateCustomPlanDraft,
  type CustomPlanDraft,
} from '../lib/customPlan'
import { ExercisePicker } from './ExercisePicker'
import { Icon } from './Icon'

export function CustomPlanEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial?: PlanTemplate
  onSave: (plan: PlanTemplate) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<CustomPlanDraft>(() =>
    initial ? planToCustomDraft(initial) : createEmptyCustomPlanDraft(),
  )
  const [pickerDayId, setPickerDayId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  const pickerDay = useMemo(
    () => draft.days.find((day) => day.id === pickerDayId),
    [draft.days, pickerDayId],
  )

  function updateDays(days: PlanDay[]) {
    setDraft((previous) => ({ ...previous, days }))
  }

  function updateDay(dayIndex: number, patch: Partial<PlanDay>) {
    updateDays(draft.days.map((day, index) => (index === dayIndex ? { ...day, ...patch } : day)))
  }

  function addDay() {
    if (draft.days.length >= MAX_CUSTOM_DAYS) return
    updateDays([...draft.days, createEmptyCustomDay(draft.days.length + 1)])
  }

  function removeDay(dayIndex: number) {
    if (draft.days.length <= MIN_CUSTOM_DAYS) return
    const removed = draft.days[dayIndex]
    if (removed.id === pickerDayId) setPickerDayId(null)
    updateDays(draft.days.filter((_, index) => index !== dayIndex))
  }

  function addExercise(exerciseId: string) {
    if (!pickerDayId) return
    updateDays(
      draft.days.map((day) => {
        if (day.id !== pickerDayId || day.exercises.some((target) => target.exerciseId === exerciseId)) return day
        const target: PlanExercise = { exerciseId, sets: 3, repMin: 8, repMax: 12 }
        return { ...day, exercises: [...day.exercises, target] }
      }),
    )
    setPickerDayId(null)
    setError(null)
  }

  function updateExercise(dayIndex: number, exerciseIndex: number, patch: Partial<PlanExercise>) {
    updateDays(
      draft.days.map((day, index) =>
        index !== dayIndex
          ? day
          : {
              ...day,
              exercises: day.exercises.map((target, targetIndex) =>
                targetIndex === exerciseIndex ? { ...target, ...patch } : target,
              ),
            },
      ),
    )
  }

  function removeExercise(dayIndex: number, exerciseIndex: number) {
    updateDays(
      draft.days.map((day, index) =>
        index !== dayIndex
          ? day
          : { ...day, exercises: day.exercises.filter((_, targetIndex) => targetIndex !== exerciseIndex) },
      ),
    )
  }

  function save() {
    const errors = validateCustomPlanDraft(draft)
    if (errors.length > 0) {
      setError(errors[0])
      return
    }
    setError(null)
    onSave(finalizeCustomPlanDraft(draft))
  }

  return (
    <div className="screen-overlay">
      <div
        className="editor-screen custom-plan-editor"
        role="dialog"
        aria-modal="true"
        aria-label={initial ? '编辑自定义计划' : '新建自定义计划'}
      >
        <header className="editor-top">
          <button type="button" className="icon-btn" aria-label="返回" onClick={onCancel}>
            <Icon name="chevronLeft" size={22} />
          </button>
          <div className="editor-top-title">
            <p className="eyebrow">MY CUSTOM PLAN</p>
            <h1>{initial ? '编辑自定义计划' : '新建自定义计划'}</h1>
          </div>
          <span className="editor-top-spacer" />
        </header>

        <div className="editor-scroll">
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <section className="editor-section">
            <div className="section-heading-row">
              <h2 className="editor-section-title">计划名称</h2>
            </div>
            <input
              className="text-input plan-name-input"
              type="text"
              value={draft.name}
              maxLength={40}
              placeholder="例如：我的推拉腿"
              aria-label="计划名称"
              onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value }))}
            />
            <textarea
              className="text-input plan-desc-input"
              rows={2}
              maxLength={240}
              value={draft.description}
              placeholder="一句话介绍（可选）"
              aria-label="计划简介"
              onChange={(event) => setDraft((previous) => ({ ...previous, description: event.target.value }))}
            />

            <fieldset className="field-group custom-equipment-field">
              <legend>训练场地</legend>
              <div className="choice-grid three-col" role="group" aria-label="训练场地">
                {EQUIPMENT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`choice${draft.equipment === option.value ? ' is-selected' : ''}`}
                    aria-pressed={draft.equipment === option.value}
                    onClick={() => setDraft((previous) => ({ ...previous, equipment: option.value as Equipment }))}
                  >
                    <span className="choice-main">
                      <span className="choice-label">{option.label}</span>
                      <span className="choice-hint">{option.hint}</span>
                    </span>
                    {draft.equipment === option.value && (
                      <span className="choice-tick" aria-hidden="true">
                        <Icon name="check" size={13} />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="editor-section">
            <div className="section-heading-row">
              <h2 className="editor-section-title">训练日</h2>
              <span className="field-note">2–{MAX_CUSTOM_DAYS} 天</span>
            </div>

            {draft.days.map((day, dayIndex) => {
              const focusParts = computeFocusBodyParts(day.exercises)
              return (
                <article className="custom-day-card" key={day.id}>
                  <header className="custom-day-head">
                    <span className="custom-day-number">{String(dayIndex + 1).padStart(2, '0')}</span>
                    <input
                      className="text-input day-name-input"
                      type="text"
                      value={day.name}
                      maxLength={30}
                      placeholder={`训练日 ${dayIndex + 1}`}
                      aria-label={`训练日 ${dayIndex + 1} 名称`}
                      onChange={(event) => updateDay(dayIndex, { name: event.target.value })}
                    />
                    {draft.days.length > MIN_CUSTOM_DAYS && (
                      <button
                        type="button"
                        className="exercise-remove"
                        aria-label={`删除训练日 ${dayIndex + 1}`}
                        onClick={() => removeDay(dayIndex)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    )}
                  </header>

                  <div className="custom-day-focus" aria-label="部位重点">
                    {focusParts.length === 0 ? (
                      <span className="fine-print">添加动作后会自动标出主要部位</span>
                    ) : (
                      focusParts.map((partId) => {
                        const part = BODY_PART_BY_ID[partId]
                        return (
                          <span
                            key={partId}
                            className="mini-part"
                            style={{ '--part-color': part.color } as CSSProperties}
                          >
                            {part.label}
                          </span>
                        )
                      })
                    )}
                  </div>

                  {day.exercises.length > 0 && (
                    <div className="custom-ex-list">
                      {day.exercises.map((target, exerciseIndex) => {
                        const exercise = EXERCISE_BY_ID[target.exerciseId]
                        if (!exercise) return null
                        const prefix = `${exercise.name} ${dayIndex + 1}-${exerciseIndex + 1}`
                        return (
                          <div className="custom-exercise" key={target.exerciseId}>
                            <div className="custom-exercise-head">
                              <span className="custom-exercise-name">{exercise.name}</span>
                              <button
                                type="button"
                                className="set-remove"
                                aria-label={`移除${exercise.name}`}
                                onClick={() => removeExercise(dayIndex, exerciseIndex)}
                              >
                                <Icon name="close" size={15} />
                              </button>
                            </div>
                            <div className="custom-exercise-fields">
                              <label>
                                <span>组数</span>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min="1"
                                  max="20"
                                  step="1"
                                  aria-label={`${prefix} 组数`}
                                  value={target.sets}
                                  onChange={(event) =>
                                    updateExercise(dayIndex, exerciseIndex, { sets: Number(event.target.value) })
                                  }
                                />
                              </label>
                              <label>
                                <span>次数下限</span>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min="1"
                                  max="50"
                                  step="1"
                                  aria-label={`${prefix} 次数下限`}
                                  value={target.repMin}
                                  onChange={(event) =>
                                    updateExercise(dayIndex, exerciseIndex, { repMin: Number(event.target.value) })
                                  }
                                />
                              </label>
                              <span className="range-dash" aria-hidden="true">
                                –
                              </span>
                              <label>
                                <span>次数上限</span>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min="1"
                                  max="100"
                                  step="1"
                                  aria-label={`${prefix} 次数上限`}
                                  value={target.repMax}
                                  onChange={(event) =>
                                    updateExercise(dayIndex, exerciseIndex, { repMax: Number(event.target.value) })
                                  }
                                />
                              </label>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm custom-add-exercise"
                    onClick={() => setPickerDayId(day.id)}
                  >
                    <Icon name="plus" size={15} /> 添加动作
                  </button>
                </article>
              )
            })}

            {draft.days.length < MAX_CUSTOM_DAYS && (
              <button type="button" className="btn btn-secondary btn-block add-day-btn" onClick={addDay}>
                <Icon name="plus" size={16} /> 添加一个训练日
              </button>
            )}
          </section>

          <div className="editor-actions">
            <button type="button" className="btn btn-primary btn-block btn-lg" onClick={save}>
              保存自定义计划
            </button>
            <button type="button" className="btn btn-text btn-block" onClick={onCancel}>
              取消
            </button>
          </div>
        </div>

        {pickerDay && (
          <ExercisePicker
            addedIds={pickerDay.exercises.map((target) => target.exerciseId)}
            onPick={addExercise}
            onClose={() => setPickerDayId(null)}
          />
        )}
      </div>
    </div>
  )
}
