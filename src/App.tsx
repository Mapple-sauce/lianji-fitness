import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppState, PlanTemplate, Profile, Tab, Workout } from './types'
import { PLAN_BY_ID } from './data/plans'
import { downloadTextFile } from './lib/download'
import { buildWeekdayMap } from './lib/recommend'
import { getPlanTemplate } from './lib/planCatalog'
import { getRestSeconds } from './lib/rest'
import { todayKey } from './lib/date'
import {
  clearStoredState,
  createInitialState,
  loadStoredState,
  saveState,
} from './lib/storage'
import {
  draftFromWorkout,
  emptyWorkoutDraft,
  setFromPlan,
  validateWorkoutDraft,
} from './lib/workoutDraft'
import { BottomNav } from './components/BottomNav'
import { WorkoutEditor } from './components/WorkoutEditor'
import { Onboarding } from './screens/Onboarding'
import { CalendarScreen, type CreateWorkoutOptions } from './screens/CalendarScreen'
import { PlansScreen } from './screens/PlansScreen'
import { StatsScreen } from './screens/StatsScreen'
import { MeScreen, type Notify } from './screens/MeScreen'

type EditorState = { draft: Workout; isNew: boolean } | null
type ToastState = { id: number; message: string; tone: 'info' | 'success' | 'error' } | null

function CorruptScreen({
  raw,
  error,
  onDownload,
  onReset,
}: {
  raw: string | null
  error: string
  onDownload: () => void
  onReset: () => void
}) {
  return (
    <main className="corrupt-screen">
      <div className="corrupt-card">
        <p className="eyebrow">LOCAL DATA ERROR</p>
        <h1>本地数据有点不对劲</h1>
        <p className="corrupt-lead">
          练记不会偷偷覆盖你的训练记录。你可以先把原始数据下载下来，再清空后重新开始。
        </p>
        <pre className="corrupt-preview">{raw ? raw.slice(0, 1600) : '（没有读取到原始内容）'}</pre>
        <p className="corrupt-error">错误：{error}</p>
        <div className="corrupt-actions">
          <button type="button" className="btn btn-secondary" onClick={onDownload}>
            下载原始数据
          </button>
          <button type="button" className="btn btn-danger-ghost" onClick={onReset}>
            清空并重新开始
          </button>
        </div>
        <p className="fine-print">原始内容仍保留在当前浏览器的本地存储中，直到你选择清空。</p>
      </div>
    </main>
  )
}

export function App() {
  const [boot] = useState(() => loadStoredState(window.localStorage))
  const [state, setState] = useState<AppState | null>(boot.ok ? boot.state : null)
  const [tab, setTab] = useState<Tab>('calendar')
  const [editor, setEditor] = useState<EditorState>(null)
  const [toast, setToast] = useState<ToastState>(null)
  const [writeError, setWriteError] = useState<string | null>(null)
  const [today, setToday] = useState(() => todayKey())
  const toastTimer = useRef<number | null>(null)

  const notify: Notify = useCallback((message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone })
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => {
      setToast(null)
      toastTimer.current = null
    }, 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!state) return
    try {
      saveState(window.localStorage, state)
      setWriteError(null)
    } catch (error) {
      setWriteError(error instanceof Error ? error.message : '未知错误')
    }
  }, [state])

  useEffect(() => {
    const timer = window.setInterval(() => setToday(todayKey()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    document.body.style.overflow = editor ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [editor])

  if (!boot.ok) {
    const raw = boot.raw
    return (
      <CorruptScreen
        raw={raw}
        error={boot.error}
        onDownload={() => downloadTextFile(`fitness-raw-${today}.txt`, raw ?? '', 'text/plain')}
        onReset={() => {
          if (!window.confirm('确定清空损坏的本地数据并重新开始吗？建议先下载原始数据。')) return
          try {
            clearStoredState(window.localStorage)
            window.location.reload()
          } catch {
            window.alert('清空失败：浏览器不允许修改本地存储。')
          }
        }}
      />
    )
  }

  const current = state
  if (!current) return <CorruptScreen raw={null} error="没有读取到状态" onDownload={() => {}} onReset={() => {}} />

  const showToast = toast && (
    <div
      key={toast.id}
      className={`toast toast-${toast.tone}`}
      role={toast.tone === 'error' ? 'alert' : 'status'}
    >
      {toast.message}
    </div>
  )

  const writeWarning = writeError && (
    <div className="storage-warning" role="alert">
      本地保存失败：{writeError}。这次改动可能没有写入，请先导出备份并检查浏览器存储空间。
    </div>
  )

  if (!current.onboardingDone) {
    return (
      <div className="app-shell app-shell-onboarding">
        <Onboarding
          today={today}
          onSkip={() => {
            setState((prev) => (prev ? { ...prev, onboardingDone: true, profile: null } : prev))
            setTab('calendar')
          }}
          onComplete={(profile: Profile, activation) => {
            const template = activation ? PLAN_BY_ID[activation.planId] : undefined
            if (activation && template) {
              let weekdayToPlanDay: ReturnType<typeof buildWeekdayMap>
              try {
                weekdayToPlanDay = buildWeekdayMap(template, activation.weekdays)
              } catch (error) {
                notify(error instanceof Error ? error.message : '训练日安排无效', 'error')
                return
              }
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      onboardingDone: true,
                      profile,
                      activePlan: { planId: template.id, startedOn: today, weekdayToPlanDay },
                    }
                  : prev,
              )
              setTab('calendar')
              notify('计划已开始，去记录今天的训练吧', 'success')
            } else {
              setState((prev) => (prev ? { ...prev, onboardingDone: true, profile } : prev))
              setTab('plans')
              notify('个人情况已保存', 'success')
            }
          }}
        />
        {showToast}
        {writeWarning}
      </div>
    )
  }

  function openCreate(date: string, options?: CreateWorkoutOptions) {
    if (!current) return
    try {
      if (options?.planId && options?.planDayId) {
        setEditor({
          draft: setFromPlan(options.planId, options.planDayId, date, current.workouts, current.customPlans),
          isNew: true,
        })
      } else {
        const draft = emptyWorkoutDraft(date)
        if (options?.bodyPart) draft.bodyParts = [options.bodyPart]
        setEditor({ draft, isNew: true })
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : '无法新建训练', 'error')
    }
  }

  function openEdit(workout: Workout) {
    setEditor({ draft: draftFromWorkout(workout), isNew: false })
  }

  function saveWorkout(draft: Workout) {
    const errors = validateWorkoutDraft(draft, today)
    if (errors.length > 0) {
      notify(errors[0], 'error')
      return
    }
    const saved: Workout = { ...draft, updatedAt: new Date().toISOString() }
    setState((prev) => {
      if (!prev) return prev
      const exists = prev.workouts.some((workout) => workout.id === saved.id)
      return {
        ...prev,
        workouts: exists
          ? prev.workouts.map((workout) => (workout.id === saved.id ? saved : workout))
          : [...prev.workouts, saved],
      }
    })
    setEditor(null)
    notify('训练已保存', 'success')
  }

  function deleteWorkout(id: string) {
    setState((prev) => (prev ? { ...prev, workouts: prev.workouts.filter((workout) => workout.id !== id) } : prev))
    setEditor(null)
    notify('已删除这次训练', 'info')
  }

  function activatePlan(planId: string, weekdays: number[]) {
    if (!current) return
    const template = getPlanTemplate(planId, current.customPlans)
    if (!template) {
      notify('计划不存在', 'error')
      return
    }
    let weekdayToPlanDay: ReturnType<typeof buildWeekdayMap>
    try {
      weekdayToPlanDay = buildWeekdayMap(template, weekdays)
    } catch (error) {
      notify(error instanceof Error ? error.message : '训练日安排无效', 'error')
      return
    }
    setState((prev) =>
      prev ? { ...prev, activePlan: { planId, startedOn: today, weekdayToPlanDay } } : prev,
    )
    notify(`已开始「${template.name}」`, 'success')
  }

  function cancelPlan() {
    setState((prev) => (prev ? { ...prev, activePlan: null } : prev))
    notify('已取消当前计划', 'info')
  }

  function saveProfile(profile: Profile) {
    setState((prev) => (prev ? { ...prev, profile } : prev))
  }

  function saveRestSeconds(seconds: number) {
    setState((prev) => (prev ? { ...prev, restSeconds: seconds } : prev))
    notify(`组间休息已设为 ${seconds} 秒`, 'success')
  }

  function saveCustomPlan(plan: PlanTemplate) {
    if (!current) return
    const wasActive = current.activePlan?.planId === plan.id
    let nextActivePlan = current.activePlan
    if (wasActive && nextActivePlan) {
      const validDays = new Set(plan.days.map((day) => day.id))
      const validEntries = Object.entries(nextActivePlan.weekdayToPlanDay).filter(
        ([, dayId]) => typeof dayId === 'string' && validDays.has(dayId),
      )
      nextActivePlan =
        validEntries.length >= 2
          ? {
              ...nextActivePlan,
              weekdayToPlanDay: Object.fromEntries(validEntries) as typeof nextActivePlan.weekdayToPlanDay,
            }
          : null
    }
    setState((prev) => {
      if (!prev) return prev
      const list = prev.customPlans ?? []
      const exists = list.some((item) => item.id === plan.id)
      return {
        ...prev,
        customPlans: exists ? list.map((item) => (item.id === plan.id ? plan : item)) : [...list, plan],
        activePlan: nextActivePlan,
      }
    })
    notify(wasActive && !nextActivePlan ? '自定义计划已保存；请重新选择训练日' : '自定义计划已保存', 'success')
  }

  function deleteCustomPlan(planId: string) {
    if (!current) return
    const wasActive = current.activePlan?.planId === planId
    setState((prev) =>
      prev
        ? {
            ...prev,
            customPlans: (prev.customPlans ?? []).filter((plan) => plan.id !== planId),
            activePlan: prev.activePlan?.planId === planId ? null : prev.activePlan,
          }
        : prev,
    )
    notify(wasActive ? '已删除自定义计划并取消当前计划' : '已删除自定义计划', 'info')
  }

  return (
    <div className="app-shell">
      <div className="app-main" aria-hidden={editor ? true : undefined} inert={editor ? true : undefined}>
        {tab === 'calendar' && (
          <CalendarScreen
            state={current}
            today={today}
            onCreate={openCreate}
            onEdit={openEdit}
            onTab={setTab}
          />
        )}
        {tab === 'plans' && (
          <PlansScreen
            state={current}
            today={today}
            onActivate={activatePlan}
            onCancelPlan={cancelPlan}
            onGoMe={() => setTab('me')}
            onSaveCustomPlan={saveCustomPlan}
            onDeleteCustomPlan={deleteCustomPlan}
          />
        )}
        {tab === 'stats' && (
          <StatsScreen state={current} today={today} onGoCalendar={() => setTab('calendar')} />
        )}
        {tab === 'me' && (
          <MeScreen
            state={current}
            onSaveProfile={saveProfile}
            onSaveRestSeconds={saveRestSeconds}
            onImport={(next) => {
              setState(next)
            }}
            onReset={() => {
              try {
                clearStoredState(window.localStorage)
              } catch {
                // A blocked localStorage write is still covered by the saved-state warning below.
              }
              setState(createInitialState())
              setTab('calendar')
              notify('已清空所有数据', 'info')
            }}
            notify={notify}
          />
        )}
      </div>

      {!editor && <BottomNav tab={tab} onChange={setTab} />}
      {editor && (
        <WorkoutEditor
          key={editor.draft.id}
          initial={editor.draft}
          isNew={editor.isNew}
          today={today}
          workouts={current.workouts}
          customPlans={current.customPlans}
          restSeconds={getRestSeconds(current)}
          onSave={saveWorkout}
          onDelete={deleteWorkout}
          onClose={() => setEditor(null)}
        />
      )}
      {showToast}
      {writeWarning}
    </div>
  )
}
