import { useMemo, useState, type CSSProperties } from 'react'
import type { BodyPart } from '../types'
import { BODY_PARTS, BODY_PART_BY_ID } from '../data/bodyParts'
import { EXERCISES } from '../data/exercises'
import { EXERCISE_EQUIPMENT_LABEL } from '../data/options'
import { Icon } from './Icon'
import { Modal } from './Modal'

export function ExercisePicker({
  addedIds,
  initialBodyPart,
  onPick,
  onClose,
}: {
  addedIds: string[]
  initialBodyPart?: BodyPart
  onPick: (exerciseId: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | BodyPart>(initialBodyPart ?? 'all')

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return EXERCISES.filter((exercise) => {
      if (filter !== 'all' && exercise.primaryBodyPart !== filter) return false
      if (needle) {
        const searchable = [exercise.name, ...(exercise.aliases ?? [])].join(' ').toLowerCase()
        if (!searchable.includes(needle)) return false
      }
      return true
    })
  }, [filter, query])

  return (
    <Modal title="选择动作" onClose={onClose} className="exercise-picker-sheet">
      <div className="picker-search">
        <Icon name="search" size={19} />
        <input
          autoFocus
          type="search"
          inputMode="search"
          placeholder="搜索动作名称…"
          aria-label="搜索动作"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="filter-scroll" role="group" aria-label="按部位筛选">
        <button
          type="button"
          className={`filter-chip${filter === 'all' ? ' is-active' : ''}`}
          aria-pressed={filter === 'all'}
          onClick={() => setFilter('all')}
        >
          全部
        </button>
        {BODY_PARTS.map((part) => (
          <button
            key={part.id}
            type="button"
            className={`filter-chip${filter === part.id ? ' is-active' : ''}`}
            aria-pressed={filter === part.id}
            onClick={() => setFilter(part.id)}
            style={{ '--part-color': part.color } as CSSProperties}
          >
            {part.label}
          </button>
        ))}
      </div>

      <p className="picker-count">共 {visible.length} 个动作</p>

      {visible.length === 0 ? (
        <div className="picker-empty">
          <p>没有找到动作。</p>
          <p className="fine-print">换个关键词，或把部位筛选切到「全部」。</p>
        </div>
      ) : (
        <ul className="exercise-list">
          {visible.map((exercise) => {
            const added = addedIds.includes(exercise.id)
            const part = BODY_PART_BY_ID[exercise.primaryBodyPart]
            return (
              <li key={exercise.id}>
                <button
                  type="button"
                  className="exercise-pick-row"
                  disabled={added}
                  aria-label={`${added ? '已添加' : '添加'}${exercise.name}`}
                  onClick={() => onPick(exercise.id)}
                >
                  <span
                    className="exercise-pick-part"
                    style={{ '--part-color': part.color } as CSSProperties}
                    aria-hidden="true"
                  >
                    {part.short}
                  </span>
                  <span className="exercise-pick-main">
                    <span className="exercise-pick-name">{exercise.name}</span>
                    <span className="exercise-pick-tags">
                      {part.label} · {EXERCISE_EQUIPMENT_LABEL[exercise.equipment]}
                    </span>
                  </span>
                  {added ? (
                    <span className="exercise-added">
                      <Icon name="check" size={14} /> 已添加
                    </span>
                  ) : (
                    <span className="exercise-pick-add" aria-hidden="true">
                      <Icon name="plus" size={18} />
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}
