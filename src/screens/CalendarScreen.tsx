import { useMemo, useState, type CSSProperties } from 'react'
import type { AppState, BodyPart, Tab, Workout } from '../types'
import { BODY_PARTS, BODY_PART_BY_ID } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import { lastPerformanceSummary } from '../data/plans'
import {
  endOfMonth,
  formatDateTitle,
  formatMonthTitle,
  isDateKey,
  monthGrid,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from '../lib/date'
import { getPlanDayForDate, getTodaySuggestion } from '../lib/suggestions'
import { Icon } from '../components/Icon'
import { Wordmark } from '../components/Wordmark'

export interface CreateWorkoutOptions {
  bodyPart?: BodyPart
  planId?: string
  planDayId?: string
}

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日']

function PartTag({ partId }: { partId: BodyPart }) {
  const part = BODY_PART_BY_ID[partId]
  return (
    <span
      className="part-tag"
      style={{ '--part-color': part.color } as CSSProperties}
    >
      <span className="part-tag-dot" aria-hidden="true" />
      {part.label}
    </span>
  )
}

export function CalendarScreen({
  state,
  today,
  onCreate,
  onEdit,
  onTab,
}: {
  state: AppState
  today: string
  onCreate: (date: string, options?: CreateWorkoutOptions) => void
  onEdit: (workout: Workout) => void
  onTab: (tab: Tab) => void
}) {
  const [anchor, setAnchor] = useState(today)
  const [selectedDate, setSelectedDate] = useState(today)
  const [agendaOpen, setAgendaOpen] = useState(false)

  const grid = useMemo(() => monthGrid(anchor), [anchor])
  const byDate = useMemo(() => {
    const map = new Map<string, Workout[]>()
    for (const workout of state.workouts) {
      const list = map.get(workout.date)
      if (list) list.push(workout)
      else map.set(workout.date, [workout])
    }
    return map
  }, [state.workouts])

  const suggestion = getTodaySuggestion(state, today)
  const selectedWorkouts = byDate.get(selectedDate) ?? []
  const selectedPlan = getPlanDayForDate(state.activePlan, selectedDate, state.customPlans)
  const todayWorkouts = byDate.get(today) ?? []
  const isFuture = selectedDate > today
  const anchorStart = startOfMonth(anchor)
  const anchorEnd = endOfMonth(anchor)
  const todayDate = parseDateKey(today)
  const agendaDates = grid.filter(
    (dateKey) =>
      dateKey >= anchorStart &&
      dateKey <= anchorEnd &&
      ((byDate.get(dateKey)?.length ?? 0) > 0 ||
        getPlanDayForDate(state.activePlan, dateKey, state.customPlans) !== null),
  )

  function shiftMonth(delta: number) {
    const d = parseDateKey(anchor)
    const key = toDateKey(new Date(d.getFullYear(), d.getMonth() + delta, 1))
    setAnchor(key)
    setSelectedDate(key)
  }

  function goToday() {
    setAnchor(today)
    setSelectedDate(today)
  }

  function selectDay(dateKey: string) {
    setSelectedDate(dateKey)
    if (dateKey < anchorStart || dateKey > anchorEnd) setAnchor(dateKey)
  }

  function openAgendaDay(dateKey: string) {
    selectDay(dateKey)
    window.requestAnimationFrame(() => {
      document.getElementById('selected-day')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <div className="page-page calendar-page">
      <h1 className="visually-hidden">训练日历</h1>
      <header className="masthead">
        <Wordmark />
        <div className="masthead-date" aria-label={`今天的日期 ${formatDateTitle(today)}`}>
          <span className="masthead-year">{todayDate.getFullYear()}</span>
          <span>{formatDateTitle(today)}</span>
        </div>
      </header>

      <section className="card calendar-card" aria-label="月历">
        <div className="calendar-kicker">
          <span className="eyebrow">MONTH VIEW / 月历</span>
          <span className="calendar-kicker-note">点日期，记录当天</span>
        </div>
        <div className="calendar-head">
          <button type="button" className="month-arrow" aria-label="上个月" onClick={() => shiftMonth(-1)}>
            <Icon name="chevronLeft" size={20} />
          </button>
          <h2 className="month-title">{formatMonthTitle(anchor)}</h2>
          <div className="calendar-head-right">
            <button type="button" className="today-link" onClick={goToday}>
              今日
            </button>
            <button type="button" className="month-arrow" aria-label="下个月" onClick={() => shiftMonth(1)}>
              <Icon name="chevronRight" size={20} />
            </button>
          </div>
        </div>

        <div className="weekday-row" aria-hidden="true">
          {WEEK_LABELS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>

        <div className="calendar-grid">
          {grid.map((dateKey) => {
            const day = parseDateKey(dateKey)
            const inMonth = dateKey >= anchorStart && dateKey <= anchorEnd
            const workouts = byDate.get(dateKey) ?? []
            const parts = BODY_PARTS.filter((part) =>
              workouts.some((workout) => workout.bodyParts.includes(part.id)),
            )
            const isSelected = dateKey === selectedDate
            const isToday = dateKey === today
            const planned = getPlanDayForDate(state.activePlan, dateKey, state.customPlans) !== null
            const labelParts = parts.map((part) => part.label).join('、')
            const classes = [
              'day-cell',
              inMonth ? '' : 'is-outside',
              isSelected ? 'is-selected' : '',
              isToday ? 'is-today' : '',
              parts.length > 0 ? 'has-workout' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={dateKey}
                type="button"
                className={classes}
                aria-pressed={isSelected}
                aria-label={`${formatDateTitle(dateKey)}${isToday ? '，今天' : ''}${
                  labelParts ? `，练了${labelParts}` : ''
                }${planned ? '，计划训练日' : ''}`}
                onClick={() => selectDay(dateKey)}
              >
                <span className="day-number">{day.getDate()}</span>
                {planned && <span className="plan-mark" aria-hidden="true" />}
                <span className="day-marks" aria-hidden="true">
                  {parts.slice(0, 3).map((part) => (
                    <span
                      key={part.id}
                      className="day-mark"
                      style={{ '--part-color': part.color } as CSSProperties}
                    >
                      {part.short}
                    </span>
                  ))}
                  {parts.length > 3 && <span className="day-more">+{parts.length - 3}</span>}
                </span>
              </button>
            )
          })}
        </div>

        <div className="calendar-foot">
          <span className="calendar-foot-dot" aria-hidden="true" />
          <span>小字 = 当天练过的部位</span>
          <span className="calendar-foot-sep" aria-hidden="true" />
          <span>空心圈 = 计划日</span>
        </div>
      </section>

      <section className="selected-day" id="selected-day" aria-label="选中日期详情">
        <div className="selected-day-head">
          <div>
            <p className="eyebrow">{selectedDate === today ? 'TODAY' : isFuture ? 'UPCOMING' : 'SELECTED DAY'}</p>
            <h2 className="selected-day-title">{formatDateTitle(selectedDate)}</h2>
          </div>
          {selectedPlan && (
            <span className="plan-pill">
              <span className="plan-pill-dot" aria-hidden="true" />
              {selectedPlan.day.name}
            </span>
          )}
        </div>

        {selectedWorkouts.length > 0 && (
          <div className="workout-list">
            {selectedWorkouts.map((workout) => (
              <article className="card day-workout" key={workout.id}>
                <div className="day-workout-top">
                  <div className="part-tag-row">
                    {workout.bodyParts.map((partId) => (
                      <PartTag key={partId} partId={partId} />
                    ))}
                  </div>
                  <button type="button" className="edit-link" onClick={() => onEdit(workout)}>
                    <Icon name="edit" size={15} /> 编辑
                  </button>
                </div>
                {workout.exercises.length > 0 ? (
                  <ul className="workout-ex-list">
                    {workout.exercises.map((logged, index) => {
                      const exercise = EXERCISE_BY_ID[logged.exerciseId]
                      return (
                        <li key={`${workout.id}-${logged.exerciseId}-${index}`}>
                          <span className="workout-ex-name">
                            {logged.displayName?.trim() || exercise?.name || '未知动作'}
                          </span>
                          <span className="workout-ex-sum">{lastPerformanceSummary(logged.sets)}</span>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="workout-body-only">只记录了部位</p>
                )}
                {(workout.durationMin !== undefined || workout.notes) && (
                  <div className="workout-meta">
                    {workout.durationMin !== undefined && (
                      <span>
                        <Icon name="clock" size={14} /> {workout.durationMin} 分钟
                      </span>
                    )}
                    {workout.notes && <span className="workout-note-text">「{workout.notes}」</span>}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {isFuture ? (
          <div className="day-prompt day-prompt-future">
            <p>这一天还没到。可以先看看计划安排，到当天再来记录。</p>
            {selectedPlan ? (
              <>
                <div className="part-tag-row day-prompt-parts">
                  {selectedPlan.day.focusBodyParts.map((partId) => (
                    <PartTag key={partId} partId={partId} />
                  ))}
                </div>
                <ul className="plan-preview-list">
                {selectedPlan.day.exercises.map((target) => (
                  <li key={target.exerciseId}>
                    <span>{EXERCISE_BY_ID[target.exerciseId]?.name}</span>
                    <span className="plan-preview-target">
                      {target.sets} 组 × {target.repMin}–{target.repMax} 次
                    </span>
                  </li>
                ))}
                </ul>
              </>
            ) : (
              <p className="fine-print">这一天没有安排训练。</p>
            )}
          </div>
        ) : selectedWorkouts.length === 0 ? (
          <>
            {selectedPlan && (
              <div className="day-prompt day-prompt-plan">
                <p>
                  <strong>{selectedPlan.day.name}</strong> 在等你。
                </p>
                <div className="part-tag-row day-prompt-parts">
                  {selectedPlan.day.focusBodyParts.map((partId) => (
                    <PartTag key={partId} partId={partId} />
                  ))}
                </div>
                <ul className="plan-preview-list">
                  {selectedPlan.day.exercises.map((target) => (
                    <li key={target.exerciseId}>
                      <span>{EXERCISE_BY_ID[target.exerciseId]?.name}</span>
                      <span className="plan-preview-target">
                        {target.sets} 组 × {target.repMin}–{target.repMax} 次
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="day-actions">
              {selectedPlan && (
                <button
                  className="btn btn-primary btn-block"
                  type="button"
                  onClick={() =>
                    onCreate(selectedDate, {
                      planId: selectedPlan.plan.id,
                      planDayId: selectedPlan.day.id,
                    })
                  }
                >
                  按计划开始 · {selectedPlan.day.name} <Icon name="arrowRight" size={17} />
                </button>
              )}
              <button
                className={selectedPlan ? 'btn btn-secondary btn-block' : 'btn btn-primary btn-block'}
                type="button"
                onClick={() => onCreate(selectedDate)}
              >
                记录这次训练 <Icon name="plus" size={17} />
              </button>
            </div>
          </>
        ) : (
          <div className="day-actions">
            {selectedPlan && (
              <button
                className="btn btn-secondary btn-block"
                type="button"
                onClick={() =>
                  onCreate(selectedDate, {
                    planId: selectedPlan.plan.id,
                    planDayId: selectedPlan.day.id,
                  })
                }
              >
                按计划再记一次
              </button>
            )}
            <button className="btn btn-primary btn-block" type="button" onClick={() => onCreate(selectedDate)}>
              再记一次训练 <Icon name="plus" size={17} />
            </button>
          </div>
        )}
      </section>

      <section className={`today-card kind-${suggestion.kind}`} aria-label="今日建议">
        <span className="today-watermark" aria-hidden="true">
          {String(todayDate.getDate()).padStart(2, '0')}
        </span>
        <div className="today-card-top">
          <span className="eyebrow">TODAY&apos;S NOTE</span>
          <span className="today-spark" aria-hidden="true">
            <Icon name="spark" size={18} />
          </span>
        </div>
        <h2 className="today-title">{suggestion.title}</h2>
        <p className="today-detail">{suggestion.detail}</p>

        {suggestion.kind === 'plan' && !suggestion.done && (
          <button
            className="today-cta"
            type="button"
            onClick={() => onCreate(today, { planId: suggestion.planId, planDayId: suggestion.planDayId })}
          >
            开始今日训练 <Icon name="arrowRight" size={16} />
          </button>
        )}
        {suggestion.kind === 'plan' && suggestion.done && (
          <div className="today-done">
            <span>
              <Icon name="check" size={15} /> 今日已完成
            </span>
            {todayWorkouts.length > 0 && (
              <button type="button" className="today-done-link" onClick={() => onEdit(todayWorkouts[0])}>
                查看记录
              </button>
            )}
          </div>
        )}
        {suggestion.kind === 'gap' && (
          <button className="today-cta" type="button" onClick={() => onCreate(today, { bodyPart: suggestion.bodyPart })}>
            去记录 <Icon name="arrowRight" size={16} />
          </button>
        )}
        {suggestion.kind === 'rest' && (
          <button className="today-cta today-cta-soft" type="button" onClick={() => onTab('plans')}>
            看看我的计划 <Icon name="arrowRight" size={16} />
          </button>
        )}
        {suggestion.kind === 'empty' && (
          <button className="today-cta" type="button" onClick={() => onTab('plans')}>
            去选一套计划 <Icon name="arrowRight" size={16} />
          </button>
        )}
      </section>

      <section className="month-agenda" aria-label="本月日程">
        <button
          type="button"
          className={`card agenda-toggle${agendaOpen ? ' is-open' : ''}`}
          aria-expanded={agendaOpen}
          onClick={() => setAgendaOpen((previous) => !previous)}
        >
          <span className="agenda-toggle-copy">
            <span className="eyebrow">MONTHLY AGENDA</span>
            <span className="agenda-toggle-title">本月日程</span>
            <span className="agenda-toggle-sub">
              {formatMonthTitle(anchor)} · {agendaDates.length} 天有记录或计划
            </span>
          </span>
          <span className="agenda-toggle-action">
            {agendaOpen ? '收起' : '展开'}
            <span className="agenda-toggle-icon" aria-hidden="true">
              <Icon name="chevronRight" size={17} />
            </span>
          </span>
        </button>

        {agendaOpen &&
          (agendaDates.length === 0 ? (
            <p className="card agenda-empty">
              这个月还没有训练记录，也没有当前计划的安排。选一套计划后，日历会提前标出训练日和动作。
            </p>
          ) : (
            <div className="agenda-list">
              {agendaDates.map((dateKey) => {
                const workouts = byDate.get(dateKey) ?? []
                const planDay = getPlanDayForDate(state.activePlan, dateKey, state.customPlans)
                const recorded = workouts.length > 0
                const partIds = recorded
                  ? BODY_PARTS.filter((part) =>
                      workouts.some((workout) => workout.bodyParts.includes(part.id)),
                    ).map((part) => part.id)
                  : (planDay?.day.focusBodyParts ?? [])
                const exerciseRows = recorded
                  ? workouts.flatMap((workout) =>
                      workout.exercises.map((logged) => {
                        const exercise = EXERCISE_BY_ID[logged.exerciseId]
                        return {
                          key: `${workout.id}-${logged.exerciseId}`,
                          name: logged.displayName?.trim() || exercise?.name || '未知动作',
                          detail: lastPerformanceSummary(logged.sets),
                          part: exercise?.primaryBodyPart,
                        }
                      }),
                    )
                  : (planDay?.day.exercises ?? []).map((target) => {
                      const exercise = EXERCISE_BY_ID[target.exerciseId]
                      return {
                        key: target.exerciseId,
                        name: exercise?.name ?? '未知动作',
                        detail: `${target.sets} 组 × ${target.repMin}–${target.repMax} 次`,
                        part: exercise?.primaryBodyPart,
                      }
                    })
                const statusLabel = recorded
                  ? workouts.length > 1
                    ? `已记录 ×${workouts.length}`
                    : '已记录'
                  : '计划'
                return (
                  <article className={`card agenda-day${recorded ? ' is-recorded' : ' is-planned'}`} key={dateKey}>
                    <button
                      type="button"
                      className="agenda-day-head"
                      aria-label={`查看 ${formatDateTitle(dateKey)} 的训练详情`}
                      onClick={() => openAgendaDay(dateKey)}
                    >
                      <span className="agenda-date">
                        <span className="agenda-date-day">{parseDateKey(dateKey).getDate()}</span>
                        <span className="agenda-date-text">
                          <span className="agenda-date-title">{formatDateTitle(dateKey)}</span>
                          <span className="agenda-date-sub">
                            {planDay
                              ? `${planDay.plan.name} · ${planDay.day.name}`
                              : recorded
                                ? '自由训练'
                                : '计划训练日'}
                          </span>
                        </span>
                      </span>
                      <span className={`agenda-status${recorded ? ' is-recorded' : ''}`}>{statusLabel}</span>
                    </button>
                    <div className="part-tag-row agenda-parts">
                      {partIds.map((partId) => (
                        <PartTag key={partId} partId={partId} />
                      ))}
                    </div>
                    {exerciseRows.length > 0 ? (
                      <div className="agenda-exercises">
                        {exerciseRows.map((row) => {
                          const part = row.part ? BODY_PART_BY_ID[row.part] : null
                          return (
                            <div className="agenda-exercise-row" key={row.key}>
                              <span className="agenda-exercise-name">
                                {part && (
                                  <span
                                    className="agenda-exercise-part"
                                    style={{ '--part-color': part.color } as CSSProperties}
                                  >
                                    {part.short}
                                  </span>
                                )}
                                {row.name}
                              </span>
                              <span className="agenda-exercise-detail">{row.detail}</span>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="agenda-body-only">只记录了部位，还没有动作明细。</p>
                    )}
                  </article>
                )
              })}
            </div>
          ))}
      </section>
    </div>
  )
}
