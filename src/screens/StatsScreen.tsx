import { useState, type CSSProperties } from 'react'
import type { AppState } from '../types'
import { BODY_PARTS } from '../data/bodyParts'
import { EXERCISE_BY_ID } from '../data/exercises'
import {
  endOfMonth,
  endOfWeek,
  formatShortDate,
  startOfMonth,
  startOfWeek,
} from '../lib/date'
import { bodyPartSetCounts, summarizeWorkouts } from '../lib/stats'
import { getExerciseRecords } from '../lib/progress'
import { Icon } from '../components/Icon'
import { ExerciseProgressModal } from '../components/ExerciseProgressModal'

type Period = 'week' | 'month'

export function StatsScreen({
  state,
  today,
  onGoCalendar,
}: {
  state: AppState
  today: string
  onGoCalendar: () => void
}) {
  const [period, setPeriod] = useState<Period>('week')
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null)
  const start = period === 'week' ? startOfWeek(today) : startOfMonth(today)
  const end = period === 'week' ? endOfWeek(today) : endOfMonth(today)
  const summary = summarizeWorkouts(state.workouts, start, end)
  const counts = bodyPartSetCounts(state.workouts, start, end)
  const bars = BODY_PARTS.map((part) => ({ ...part, count: counts[part.id] }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
  const maxCount = Math.max(1, ...bars.map((entry) => entry.count))
  const numberFormatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 })
  const records = getExerciseRecords(state.workouts)

  return (
    <div className="page-page stats-page">
      <header className="page-head stats-head">
        <div>
          <p className="eyebrow">STATS / 统计</p>
          <h1 className="page-title">训练留下的痕迹。</h1>
        </div>
        <div className="segmented" role="group" aria-label="统计周期">
          <button
            type="button"
            className={period === 'week' ? 'is-active' : ''}
            aria-pressed={period === 'week'}
            onClick={() => setPeriod('week')}
          >
            本周
          </button>
          <button
            type="button"
            className={period === 'month' ? 'is-active' : ''}
            aria-pressed={period === 'month'}
            onClick={() => setPeriod('month')}
          >
            本月
          </button>
        </div>
      </header>

      <p className="stats-range">
        {formatShortDate(start)} — {formatShortDate(end)}
      </p>

      {summary.workoutCount === 0 ? (
        <section className="card empty-state" aria-label="暂无训练">
          <div className="empty-zero" aria-hidden="true">
            00
          </div>
          <h2>{period === 'week' ? '这周' : '这个月'}还没有训练记录</h2>
          <p>去日历页，把今天的一次训练记下来吧。</p>
          <button className="btn btn-primary" type="button" onClick={onGoCalendar}>
            去记录 <Icon name="arrowRight" size={17} />
          </button>
        </section>
      ) : (
        <>
          <section className="stat-grid" aria-label="训练总览">
            <div className="card stat-tile stat-tile-ink">
              <span className="stat-label">训练次数</span>
              <span className="stat-number">{summary.workoutCount}</span>
              <span className="stat-caption">每一次都算数</span>
            </div>
            <div className="card stat-tile">
              <span className="stat-label">训练天数</span>
              <span className="stat-number">{summary.trainingDays}</span>
              <span className="stat-caption">有记录的日子</span>
            </div>
            <div className="card stat-tile">
              <span className="stat-label">总组数</span>
              <span className="stat-number">{summary.totalSets}</span>
              <span className="stat-caption">完成的所有组</span>
            </div>
            <div className="card stat-tile">
              <span className="stat-label">总容量</span>
              <span className="stat-number">
                {numberFormatter.format(summary.totalVolume)}
                <small>kg</small>
              </span>
              <span className="stat-caption">重量 × 次数</span>
            </div>
          </section>

          <section className="card stats-bars-card" aria-label="各部位组数">
            <div className="section-title-row">
              <h2 className="section-title">各部位组数</h2>
              <span className="field-note">{period === 'week' ? '本周' : '本月'}</span>
            </div>
            {bars.length === 0 ? (
              <p className="stats-empty-parts">
                你只记录了训练部位，还没有动作明细。添加动作后，这里就会显示每个部位练了多少组。
              </p>
            ) : (
              <div className="stat-bars">
                {bars.map((entry) => (
                  <div className="stat-bar-row" key={entry.id}>
                    <span className="stat-bar-label">{entry.label}</span>
                    <div
                      className="stat-bar-track"
                      role="img"
                      aria-label={`${entry.label} ${entry.count} 组`}
                    >
                      <span
                        className="stat-bar-fill"
                        style={{
                          width: `${Math.max(6, (entry.count / maxCount) * 100)}%`,
                          '--part-color': entry.color,
                        } as CSSProperties}
                      />
                    </div>
                    <span className="stat-bar-count">{entry.count}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="fine-print stats-note">
              只统计有动作明细的记录；只记录了部位的训练，会计入训练次数，但不计入部位组数。
            </p>
          </section>

          <p className="fine-print stats-foot">
            总容量 = 每组「重量 × 次数」之和；重量为空的自重动作按 0 计。
          </p>
        </>
      )}

      {records.length > 0 && (
        <section className="card records-card" aria-label="动作纪录">
          <div className="section-title-row">
            <h2 className="section-title">动作纪录</h2>
            <span className="field-note">全部训练</span>
          </div>
          <p className="records-copy">点一个动作，看看估算 1RM 和最近几次的变化。</p>
          <div className="record-list">
            {records.map((record) => {
              const exercise = EXERCISE_BY_ID[record.exerciseId]
              if (!exercise) return null
              return (
                <button
                  type="button"
                  key={record.exerciseId}
                  className="record-row"
                  aria-label={`查看${exercise.name}的进展`}
                  onClick={() => setSelectedExerciseId(record.exerciseId)}
                >
                  <span className="record-main">
                    <span className="record-name">{exercise.name}</span>
                    <span className="record-sub">
                      {record.sessions} 次训练 · 最近 {formatShortDate(record.lastDate)}
                    </span>
                  </span>
                  <span className="record-value">
                    <strong>{record.bestE1rm !== null ? record.bestE1rm : record.bestReps}</strong>
                    <small>{record.bestE1rm !== null ? 'kg 估算' : '次'}</small>
                  </span>
                  <Icon name="chevronRight" size={18} />
                </button>
              )
            })}
          </div>
          <p className="fine-print records-footnote">
            估算 1RM 按 Epley 公式计算，仅作为趋势参考，不等于真实极限重量。
          </p>
        </section>
      )}

      {selectedExerciseId && (
        <ExerciseProgressModal
          exerciseId={selectedExerciseId}
          workouts={state.workouts}
          onClose={() => setSelectedExerciseId(null)}
        />
      )}
    </div>
  )
}
