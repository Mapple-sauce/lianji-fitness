import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { PlanTemplate, Workout } from '../types'
import { BODY_PARTS, BODY_PART_BY_ID } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { getExerciseGuide } from '../data/exerciseGuides'
import { getPlanExercise, lastPerformanceSummary } from '../data/plans'
import { getProgressionHint } from '../lib/recommend'
import { DEFAULT_REST_SECONDS } from '../lib/rest'
import { getLastExerciseEntry } from '../lib/stats'
import {
  draftWithExercise,
  findPlanDayById,
  targetForDraft,
  validateWorkoutDraft,
} from '../lib/workoutDraft'
import { ExercisePicker } from './ExercisePicker'
import { ExerciseGuideModal } from './ExerciseGuideModal'
import { Icon } from './Icon'

function cloneSets(sets: { weightKg: number | null; reps: number }[]) {
  return sets.map((set) => ({ weightKg: set.weightKg, reps: set.reps }))
}

function playRestBeep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.26)
    window.setTimeout(() => void ctx.close(), 400)
  } catch {
    // Sound is a nice-to-have; the visible timer and vibration still work.
  }
}

export function WorkoutEditor({
  initial,
  isNew,
  today,
  workouts,
  customPlans = [],
  restSeconds = DEFAULT_REST_SECONDS,
  onSave,
  onDelete,
  onClose,
}: {
  initial: Workout
  isNew: boolean
  today: string
  workouts: Workout[]
  customPlans?: PlanTemplate[]
  restSeconds?: number
  onSave: (draft: Workout) => void
  onDelete: (workoutId: string) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<Workout>(initial)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [guideId, setGuideId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [restMessage, setRestMessage] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const planContext = useMemo(
    () => (draft.planDayId ? findPlanDayById(draft.planDayId, customPlans) : null),
    [draft.planDayId, customPlans],
  )

  useEffect(() => {
    if (restEndsAt === null) return
    const tick = () => {
      const now = Date.now()
      setNowMs(now)
      if (now >= restEndsAt) {
        setRestEndsAt(null)
        setRestMessage('休息结束，开始下一组吧')
        if (typeof navigator.vibrate === 'function') navigator.vibrate(200)
        playRestBeep()
      }
    }
    tick()
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [restEndsAt])

  function startRest(seconds: number) {
    setNowMs(Date.now())
    setRestMessage(null)
    setRestEndsAt(Date.now() + seconds * 1000)
  }

  function togglePart(partId: (typeof BODY_PARTS)[number]['id']) {
    setDraft((prev) => ({
      ...prev,
      bodyParts: prev.bodyParts.includes(partId)
        ? prev.bodyParts.filter((id) => id !== partId)
        : [...prev.bodyParts, partId],
    }))
  }

  function addExercise(exerciseId: string) {
    setDraft((prev) => draftWithExercise(prev, exerciseId, workouts, customPlans))
    setPickerOpen(false)
    setError(null)
  }

  function removeExercise(index: number) {
    setDraft((prev) => ({ ...prev, exercises: prev.exercises.filter((_, i) => i !== index) }))
  }

  function updateSet(exIndex: number, setIndex: number, patch: Partial<{ weightKg: number | null; reps: number }>) {
    setDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((exercise, i) =>
        i !== exIndex
          ? exercise
          : {
              ...exercise,
              sets: exercise.sets.map((set, j) => (j === setIndex ? { ...set, ...patch } : set)),
            },
      ),
    }))
  }

  function addSet(exIndex: number) {
    setDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((exercise, i) => {
        if (i !== exIndex) return exercise
        const last = exercise.sets[exercise.sets.length - 1] ?? { weightKg: null, reps: 10 }
        return { ...exercise, sets: [...exercise.sets, { ...last }] }
      }),
    }))
  }

  function removeSet(exIndex: number, setIndex: number) {
    setDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((exercise, i) =>
        i !== exIndex || exercise.sets.length <= 1
          ? exercise
          : { ...exercise, sets: exercise.sets.filter((_, j) => j !== setIndex) },
      ),
    }))
  }

  function copyLast() {
    const candidates = workouts
      .filter((workout) => workout.id !== draft.id)
      .slice()
      .sort((a, b) =>
        a.date === b.date ? b.updatedAt.localeCompare(a.updatedAt) : b.date.localeCompare(a.date),
      )
    const last = candidates[0]
    if (!last) {
      setError('还没有可以复制的训练记录')
      return
    }
    setDraft((prev) => ({
      ...prev,
      bodyParts: [...last.bodyParts],
      exercises: last.exercises.map((entry) => ({
        ...(entry.displayName !== undefined ? { displayName: entry.displayName } : {}),
        exerciseId: entry.exerciseId,
        sets: cloneSets(entry.sets),
      })),
    }))
    setError(null)
  }

  function save() {
    const errors = validateWorkoutDraft(draft, today)
    if (errors.length > 0) {
      setError(errors[0])
      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setError(null)
    onSave(draft)
  }

  function remove() {
    if (window.confirm('确定删除这次训练吗？这一步不能撤销。')) onDelete(draft.id)
  }

  function setExerciseDisplayName(exIndex: number, value: string) {
    setDraft((previous) => ({
      ...previous,
      exercises: previous.exercises.map((exercise, index) =>
        index === exIndex ? { ...exercise, displayName: value } : exercise,
      ),
    }))
  }

  function finishRenaming(exIndex: number) {
    setRenamingId(null)
    setDraft((previous) => ({
      ...previous,
      exercises: previous.exercises.map((exercise, index) => {
        if (index !== exIndex || exercise.displayName === undefined) return exercise
        const trimmed = exercise.displayName.trim()
        if (trimmed.length === 0) {
          const { displayName: _removed, ...rest } = exercise
          return rest
        }
        return trimmed === exercise.displayName ? exercise : { ...exercise, displayName: trimmed }
      }),
    }))
  }

  const restRemainingSeconds =
    restEndsAt === null ? 0 : Math.max(0, Math.ceil((restEndsAt - nowMs) / 1000))
  const restDisplay = `${Math.floor(restRemainingSeconds / 60)}:${String(restRemainingSeconds % 60).padStart(2, '0')}`

  return (
    <div className="screen-overlay">
      <div className="editor-screen" role="dialog" aria-modal="true" aria-label={isNew ? '记录训练' : '编辑训练'}>
        <header className="editor-top">
          <button type="button" className="icon-btn" aria-label="返回" onClick={onClose}>
            <Icon name="chevronLeft" size={22} />
          </button>
          <div className="editor-top-title">
            <p className="eyebrow">{isNew ? 'NEW SESSION' : 'EDIT SESSION'}</p>
            <h1>{isNew ? '记录训练' : '编辑训练'}</h1>
          </div>
          {isNew ? (
            <button type="button" className="editor-copy" onClick={copyLast}>
              复制上次
            </button>
          ) : (
            <span className="editor-top-spacer" />
          )}
        </header>

        <div className="editor-scroll" ref={scrollRef}>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          {planContext && (
            <p className="plan-context">
              <span className="plan-pill-dot" aria-hidden="true" />
              来自计划 · {planContext.plan.name} / {planContext.day.name}
            </p>
          )}

          <label className="date-field">
            <span>训练日期</span>
            <input
              type="date"
              value={draft.date}
              max={today}
              aria-label="训练日期"
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  date: event.target.value,
                  planDayId: event.target.value === prev.date ? prev.planDayId : undefined,
                }))
              }
            />
          </label>

          <section className="editor-section" aria-labelledby="parts-label">
            <div className="section-heading-row">
              <h2 id="parts-label" className="editor-section-title">
                今天练了哪些部位？
              </h2>
              <span className="field-note">可多选</span>
            </div>
            <div className="part-chip-grid">
              {BODY_PARTS.map((part) => {
                const active = draft.bodyParts.includes(part.id)
                return (
                  <button
                    key={part.id}
                    type="button"
                    className={`part-chip${active ? ' is-active' : ''}`}
                    style={{ '--part-color': part.color } as CSSProperties}
                    aria-pressed={active}
                    onClick={() => togglePart(part.id)}
                  >
                    {part.label}
                  </button>
                )
              })}
            </div>
            {draft.bodyParts.length === 1 && (
              <p className="part-filter-hint">
                已选「{BODY_PART_BY_ID[draft.bodyParts[0]].label}」：点「添加动作」会先显示这个部位的动作。
              </p>
            )}
          </section>

          <section className="editor-section" aria-labelledby="exercises-label">
            <div className="section-heading-row">
              <h2 id="exercises-label" className="editor-section-title">
                动作
              </h2>
              <span className="field-note">组数 · 重量 · 次数</span>
            </div>

            {draft.exercises.length === 0 ? (
              <div className="editor-empty">
                <p>还没有动作。</p>
                <p>只想在日历上留个痕迹，可以直接选部位保存；想记详细一点，就添加一个动作。</p>
              </div>
            ) : (
              draft.exercises.map((entry, exIndex) => {
                const exercise = EXERCISE_BY_ID[entry.exerciseId]
                if (!exercise) return null
                const part = BODY_PART_BY_ID[exercise.primaryBodyPart]
                const last = getLastExerciseEntry(workouts, entry.exerciseId, draft.date)
                const target = planContext
                  ? getPlanExercise(planContext.day, entry.exerciseId)
                  : targetForDraft(draft, entry.exerciseId, customPlans)
                const hint = getProgressionHint(last, target)
                const guide = getExerciseGuide(entry.exerciseId)
                return (
                  <article className="exercise-card" key={entry.exerciseId}>
                    <header className="exercise-card-head">
                      <div className="exercise-title-wrap">
                        <span
                          className="exercise-part-badge"
                          style={{ '--part-color': part.color } as CSSProperties}
                          aria-hidden="true"
                        >
                          {part.short}
                        </span>
                        <div>
                          <div className="exercise-name-row">
                            {renamingId === entry.exerciseId ? (
                              <input
                                className="exercise-name-input"
                                type="text"
                                maxLength={40}
                                autoFocus
                                value={entry.displayName ?? exercise.name}
                                aria-label={`编辑${exercise.name}的动作名字`}
                                onChange={(event) => setExerciseDisplayName(exIndex, event.target.value)}
                                onBlur={() => finishRenaming(exIndex)}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter') event.currentTarget.blur()
                                  if (event.key === 'Escape') {
                                    setExerciseDisplayName(exIndex, exercise.name)
                                    event.currentTarget.blur()
                                  }
                                }}
                              />
                            ) : (
                              <>
                                <h3 className="exercise-name">{entry.displayName?.trim() || exercise.name}</h3>
                                <button
                                  type="button"
                                  className="exercise-rename-btn"
                                  aria-label={`编辑${exercise.name}的动作名字`}
                                  title="只改这次训练里显示的名字，不影响动作库"
                                  onClick={() => setRenamingId(entry.exerciseId)}
                                >
                                  改名
                                </button>
                              </>
                            )}
                            {guide && (
                              <button
                                type="button"
                                className="exercise-guide-btn"
                                aria-label={`查看${exercise.name}的动作图解`}
                                onClick={() => setGuideId(entry.exerciseId)}
                              >
                                动作图解
                              </button>
                            )}
                          </div>
                          <p className="exercise-sub">
                            {last
                              ? `上次：${lastPerformanceSummary(last.sets)}`
                              : target
                                ? `目标 ${target.sets} 组 × ${target.repMin}–${target.repMax} 次`
                                : '第一次记录这个动作'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="exercise-remove"
                        aria-label={`移除${exercise.name}`}
                        onClick={() => removeExercise(exIndex)}
                      >
                        <Icon name="close" size={17} />
                      </button>
                    </header>

                    {hint && (
                      <p className="progress-hint">
                        <Icon name="spark" size={14} /> {hint}
                      </p>
                    )}

                    <div className="set-table">
                      <div className="set-header" aria-hidden="true">
                        <span>组</span>
                        <span>重量 kg</span>
                        <span>次数</span>
                        <span />
                      </div>
                      {entry.sets.map((set, setIndex) => (
                        <div className="set-row" key={setIndex}>
                          <span className="set-index">{setIndex + 1}</span>
                          <input
                            className="set-input"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.5"
                            placeholder="自重"
                            aria-label={`${exercise.name} 第 ${setIndex + 1} 组重量`}
                            value={set.weightKg !== null && Number.isFinite(set.weightKg) ? set.weightKg : ''}
                            onFocus={(event) => event.currentTarget.select()}
                            onChange={(event) => {
                              const raw = event.target.value
                              updateSet(exIndex, setIndex, { weightKg: raw === '' ? null : Number(raw) })
                            }}
                          />
                          <input
                            className="set-input"
                            type="number"
                            inputMode="numeric"
                            min="1"
                            step="1"
                            aria-label={`${exercise.name} 第 ${setIndex + 1} 组次数`}
                            value={set.reps === 0 ? '' : set.reps}
                            onFocus={(event) => event.currentTarget.select()}
                            onChange={(event) => {
                              const raw = event.target.value
                              updateSet(exIndex, setIndex, { reps: raw === '' ? 0 : Number(raw) })
                            }}
                          />
                          <button
                            type="button"
                            className="set-remove"
                            aria-label={`删除${exercise.name}第 ${setIndex + 1} 组`}
                            disabled={entry.sets.length <= 1}
                            onClick={() => removeSet(exIndex, setIndex)}
                          >
                            <Icon name="close" size={14} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button type="button" className="add-set-btn" onClick={() => addSet(exIndex)}>
                      <Icon name="plus" size={15} /> 添加一组
                    </button>
                  </article>
                )
              })
            )}

            <button
              type="button"
              className="btn btn-secondary btn-block add-exercise-btn"
              onClick={() => setPickerOpen(true)}
            >
              <Icon name="plus" size={18} /> 添加动作
            </button>
          </section>

          <section className="editor-section editor-optional">
            <div className="optional-grid">
              <label className="optional-field optional-duration">
                <span>时长（可选）</span>
                <span className="duration-input-wrap">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="5"
                    placeholder="60"
                    aria-label="训练时长（分钟）"
                    value={draft.durationMin ?? ''}
                    onChange={(event) => {
                      const raw = event.target.value
                      setDraft((prev) => ({ ...prev, durationMin: raw === '' ? undefined : Number(raw) }))
                    }}
                  />
                  <span>分钟</span>
                </span>
              </label>
              <label className="optional-field">
                <span>备注（可选）</span>
                <textarea
                  rows={2}
                  maxLength={300}
                  placeholder="今天状态怎么样？"
                  aria-label="训练备注"
                  value={draft.notes ?? ''}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, notes: event.target.value || undefined }))
                  }
                />
              </label>
            </div>
          </section>

          <div className="editor-actions">
            <button type="button" className="btn btn-primary btn-block btn-lg" onClick={save}>
              保存训练
            </button>
            {!isNew && (
              <button type="button" className="btn btn-danger-ghost btn-block" onClick={remove}>
                <Icon name="trash" size={17} /> 删除这次训练
              </button>
            )}
          </div>
        </div>

        {draft.exercises.length > 0 && (
          <div className={`rest-dock${restEndsAt !== null ? ' is-running' : ''}`} role="group" aria-label="组间休息计时器">
            {restEndsAt !== null ? (
              <>
                <span className="rest-kicker">休息中</span>
                <span className="rest-countdown" aria-live="polite">
                  {restDisplay}
                </span>
                <button
                  type="button"
                  className="rest-add"
                  onClick={() => setRestEndsAt((previous) => (previous === null ? null : previous + 30_000))}
                >
                  +30 秒
                </button>
                <button
                  type="button"
                  className="rest-stop"
                  onClick={() => {
                    setRestEndsAt(null)
                    setRestMessage(null)
                  }}
                >
                  结束
                </button>
              </>
            ) : (
              <>
                <span className="rest-kicker">{restMessage ?? '组间休息'}</span>
                <div className="rest-presets">
                  <button type="button" className="rest-start" onClick={() => startRest(restSeconds)}>
                    开始 {restSeconds} 秒
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {pickerOpen && (
          <ExercisePicker
            addedIds={draft.exercises.map((entry) => entry.exerciseId)}
            initialBodyPart={draft.bodyParts.length === 1 ? draft.bodyParts[0] : undefined}
            onPick={addExercise}
            onClose={() => setPickerOpen(false)}
          />
        )}
        {guideId && (
          <ExerciseGuideModal
            exerciseId={guideId}
            displayName={draft.exercises.find((entry) => entry.exerciseId === guideId)?.displayName}
            onClose={() => setGuideId(null)}
          />
        )}
      </div>
    </div>
  )
}
