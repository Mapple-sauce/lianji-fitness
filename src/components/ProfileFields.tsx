import type { Equipment, Experience, Goal, Profile } from '../types'
import {
  DAYS_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
} from '../data/options'
import { Icon } from './Icon'

function Choice({
  selected,
  label,
  hint,
  onClick,
}: {
  selected: boolean
  label: string
  hint?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`choice${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className="choice-main">
        <span className="choice-label">{label}</span>
        {hint && <span className="choice-hint">{hint}</span>}
      </span>
      {selected && (
        <span className="choice-tick" aria-hidden="true">
          <Icon name="check" size={13} />
        </span>
      )}
    </button>
  )
}

export function ProfileFields({
  value,
  onChange,
}: {
  value: Profile
  onChange: (next: Profile) => void
}) {
  return (
    <div className="profile-fields">
      <fieldset className="field-group">
        <legend>你的目标</legend>
        <div className="choice-grid two-col" role="group" aria-label="你的目标">
          {GOAL_OPTIONS.map((option) => (
            <Choice
              key={option.value}
              selected={value.goal === option.value}
              label={option.label}
              hint={option.hint}
              onClick={() => onChange({ ...value, goal: option.value as Goal })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend>训练经验</legend>
        <div className="choice-grid two-col" role="group" aria-label="训练经验">
          {EXPERIENCE_OPTIONS.map((option) => (
            <Choice
              key={option.value}
              selected={value.experience === option.value}
              label={option.label}
              hint={option.hint}
              onClick={() => onChange({ ...value, experience: option.value as Experience })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend>每周能练几天</legend>
        <div className="choice-grid four-col" role="group" aria-label="每周能练几天">
          {DAYS_OPTIONS.map((option) => (
            <Choice
              key={option.value}
              selected={value.daysPerWeek === option.value}
              label={option.label}
              onClick={() => onChange({ ...value, daysPerWeek: option.value })}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend>主要在哪里练</legend>
        <div className="choice-grid three-col" role="group" aria-label="主要在哪里练">
          {EQUIPMENT_OPTIONS.map((option) => (
            <Choice
              key={option.value}
              selected={value.equipment === option.value}
              label={option.label}
              hint={option.hint}
              onClick={() => onChange({ ...value, equipment: option.value as Equipment })}
            />
          ))}
        </div>
      </fieldset>
    </div>
  )
}
