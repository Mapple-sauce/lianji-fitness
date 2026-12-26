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

      <section className="card calendar-card" aria-label="月历">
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

      <section className="selected-day" aria-label="选中日期详情">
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
                          <span className="workout-ex-name">{exercise?.name ?? '未知动作'}</span>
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
    </div>
  )
}
