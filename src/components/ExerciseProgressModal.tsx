import { useMemo } from 'react'
import type { Workout } from '../types'
import { EXERCISE_BY_ID } from '../data/exercises'
import { formatShortDate } from '../lib/date'
import { getExerciseProgress, type ExerciseProgressPoint } from '../lib/progress'
import { Modal } from './Modal'

function Chart({ points }: { points: ExerciseProgressPoint[] }) {
  const width = 320
  const height = 148
  const padX = 24
  const padY = 18
  const values = points.map((point) => point.bestE1rm!)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = Math.max(1, max - min)
  const low = min - span * 0.2
  const high = max + span * 0.2
  const xAt = (index: number) =>
    points.length === 1 ? width / 2 : padX + (index * (width - padX * 2)) / (points.length - 1)
  const yAt = (value: number) => height - padY - ((value - low) / (high - low)) * (height - padY * 2)
  const coords = points.map((point, index) => [xAt(index), yAt(point.bestE1rm!)] as const)
  const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area =
    points.length > 1
      ? `${padX},${height - padY} ${line} ${(width - padX).toFixed(1)},${height - padY}`
      : ''
  const label = `1RM 估算走势：${points
    .map((point) => `${formatShortDate(point.date)} ${point.bestE1rm} kg`)
    .join('；')}`

  return (
    <>
      <svg className="progress-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        <line className="progress-grid" x1={padX} y1={yAt(high)} x2={width - padX} y2={yAt(high)} />
        <line className="progress-grid" x1={padX} y1={yAt(low)} x2={width - padX} y2={yAt(low)} />
        {area && <polygon className="progress-area" points={area} />}
        {points.length > 1 && <polyline className="progress-line" points={line} />}
        {coords.map(([x, y], index) => (
          <circle
            key={points[index].date}
            className={`progress-dot${index === points.length - 1 ? ' is-latest' : ''}`}
            cx={x}
            cy={y}
            r={index === points.length - 1 ? 4.6 : 3.4}
          />
        ))}
      </svg>
      <div className="progress-axis" aria-hidden="true">
        <span>{formatShortDate(points[0].date)}</span>
        {points.length > 1 && <span>{formatShortDate(points[points.length - 1].date)}</span>}
      </div>
    </>
  )
}

export function ExerciseProgressModal({
  exerciseId,
  workouts,
  onClose,
}: {
  exerciseId: string
  workouts: Workout[]
  onClose: () => void
}) {
  const exercise = EXERCISE_BY_ID[exerciseId]
  const points = useMemo(() => getExerciseProgress(workouts, exerciseId), [workouts, exerciseId])
  const e1rmPoints = points.filter((point) => point.bestE1rm !== null)
  const sessions = points.reduce((total, point) => total + point.sessions, 0)
  const bestE1rm = e1rmPoints.reduce((best, point) => Math.max(best, point.bestE1rm ?? 0), 0)
  const bestWeight = points.reduce((best, point) => Math.max(best, point.bestWeight ?? 0), 0)
  const bestReps = points.reduce((best, point) => Math.max(best, point.bestReps), 0)
  const latest = points.length > 0 ? points[points.length - 1] : null
  const latestE1rm = latest?.bestE1rm ?? null

  return (
    <Modal title={exercise?.name ?? '动作进展'} onClose={onClose} className="progress-sheet">
      <p className="sheet-copy">
        共 {sessions} 次训练 · 最近一次 {latest ? formatShortDate(latest.date) : '—'}
      </p>

      <div className="progress-stats">
        <div className="progress-stat progress-stat-accent">
          <span>最佳估算 1RM</span>
          <strong>
            {bestE1rm > 0 ? bestE1rm : '—'}
            {bestE1rm > 0 && <small>kg</small>}
          </strong>
        </div>
        <div className="progress-stat">
          <span>最重一组</span>
          <strong>
            {bestWeight > 0 ? bestWeight : '自重'}
            {bestWeight > 0 && <small>kg</small>}
          </strong>
        </div>
        <div className="progress-stat">
          <span>最近估算</span>
          <strong>
            {latestE1rm !== null ? latestE1rm : '—'}
            {latestE1rm !== null && <small>kg</small>}
          </strong>
        </div>
      </div>

      {e1rmPoints.length > 0 ? (
        <section className="progress-chart-card" aria-label="1RM 估算走势">
          <div className="section-title-row">
            <h3 className="section-title">估算 1RM 走势</h3>
            <span className="field-note">kg · Epley</span>
          </div>
          <Chart points={e1rmPoints} />
        </section>
      ) : (
        <p className="progress-no-weight">
          这些记录都没有可用的重量，所以暂时没有 1RM 估算。最佳次数是 {bestReps} 次；开始记录重量后，这里会出现走势曲线。
        </p>
      )}

      <section className="progress-history" aria-label="每次训练">
        <h3 className="section-title">每次训练</h3>
        <ol className="progress-history-list">
          {[...points].reverse().map((point) => (
            <li key={point.date}>
              <span className="progress-history-date">{formatShortDate(point.date)}</span>
              <span className="progress-history-main">
                <strong>
                  {point.bestE1rm !== null ? (
                    <>
                      {point.bestE1rm}
                      <small>kg 估算 1RM</small>
                    </>
                  ) : (
                    <>
                      {point.bestReps}
                      <small>次 · 自重</small>
                    </>
                  )}
                </strong>
                <span>
                  {point.bestWeight !== null ? `最重 ${point.bestWeight}kg` : '自重'} · {point.totalSets} 组
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <p className="fine-print progress-footnote">
        估算 1RM 使用 Epley 公式：重量 ×（1 + 次数 ÷ 30），保留 0.1kg。它只是趋势参考，不等于真实极限重量。
      </p>
    </Modal>
  )
}
