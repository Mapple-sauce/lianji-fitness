import { useState } from 'react'
import type { PlanTemplate } from '../types'
import { Modal } from './Modal'
import { WeekdaySelect } from './WeekdaySelect'

export function WeekdayPickerDialog({
  plan,
  initialWeekdays,
  isReplacing,
  onCancel,
  onConfirm,
}: {
  plan: PlanTemplate
  initialWeekdays?: number[]
  isReplacing: boolean
  onCancel: () => void
  onConfirm: (weekdays: number[]) => void
}) {
  const initial =
    initialWeekdays && initialWeekdays.length >= 2 && initialWeekdays.length <= plan.days.length
      ? [...new Set(initialWeekdays)]
      : [...plan.recommendedWeekdays]
  const [selected, setSelected] = useState<number[]>(initial)
  const valid = selected.length >= 2 && selected.length <= plan.days.length

  return (
    <Modal title={isReplacing ? '更换训练日' : '安排训练日'} onClose={onCancel} className="weekday-sheet">
      <p className="sheet-copy">
        <strong>{plan.name}</strong> 有 {plan.days.length} 个训练日。选 2 到 {plan.days.length} 天，按周一到周日的顺序排进一周。
      </p>
      <WeekdaySelect template={plan} selected={selected} onChange={setSelected} />
      <div className="sheet-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          取消
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!valid}
          onClick={() => onConfirm(selected)}
        >
          {isReplacing ? '确认更换' : '开始这个计划'}
        </button>
      </div>
    </Modal>
  )
}
