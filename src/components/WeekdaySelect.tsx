import type { PlanTemplate, WeekdayKey } from '../types'
import { getPlanDay } from '../data/plans'
import { weekdayLabel } from '../lib/date'
import { WEEKDAY_PICKER_ORDER, buildWeekdayMap } from '../lib/recommend'
import { Icon } from './Icon'

export function WeekdaySelect({
  template,
  selected,
  onChange,
}: {
  template: PlanTemplate
  selected: number[]
  onChange: (next: number[]) => void
}) {
  const max = template.days.length

  function toggle(weekday: number) {
    if (selected.includes(weekday)) {
      onChange(selected.filter((d) => d !== weekday))
    } else if (selected.length < max) {
      onChange([...selected, weekday])
    }
  }

  let mapping: Partial<Record<WeekdayKey, string>> | null = null
  try {
    mapping = buildWeekdayMap(template, selected)
  } catch {
    mapping = null
  }

  return (
    <div className="weekday-select">
      <div className="weekday-grid" role="group" aria-label="每周训练日">
        {WEEKDAY_PICKER_ORDER.map((weekday) => {
          const active = selected.includes(weekday)
          const maxed = !active && selected.length >= max
          return (
            <button
              key={weekday}
              type="button"
              className={`weekday-chip${active ? ' is-active' : ''}`}
              aria-pressed={active}
              disabled={maxed}
              onClick={() => toggle(weekday)}
            >
              {weekdayLabel(weekday).replace('周', '')}
            </button>
          )
        })}
      </div>

      <p className="weekday-hint" role="status">
        {selected.length < 2
          ? `至少选 2 天，最多 ${max} 天`
          : mapping
            ? `已选 ${selected.length} 天，按周一到周日的顺序排入计划`
            : `最多选 ${max} 天`}
      </p>

      {mapping && (
        <ul className="weekday-map" aria-label="训练日安排预览">
          {Object.entries(mapping).map(([weekdayKey, dayId]) => {
            const day = dayId ? getPlanDay(template, dayId) : undefined
            return (
              <li key={weekdayKey}>
                <span className="weekday-map-day">
                  {weekdayLabel(Number(weekdayKey))} <Icon name="arrowRight" size={12} />
                </span>
                <span className="weekday-map-name">{day?.name}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
