import type { Tab } from '../types'
import { Icon, type IconName } from './Icon'

const items: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'calendar', label: '日历', icon: 'calendar' },
  { id: 'plans', label: '计划', icon: 'plans' },
  { id: 'stats', label: '统计', icon: 'stats' },
  { id: 'me', label: '我的', icon: 'me' },
]

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="主导航">
      {items.map((item) => {
        const active = tab === item.id
        return (
          <button
            key={item.id}
            type="button"
            className={`nav-item${active ? ' is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(item.id)}
          >
            <span className="nav-icon">
              <Icon name={item.icon} size={21} />
            </span>
            <span className="nav-label">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
