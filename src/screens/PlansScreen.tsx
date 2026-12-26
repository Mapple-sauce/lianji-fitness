import { useState } from 'react'
import type { AppState, PlanTemplate } from '../types'
import { PLANS, getPlanDay } from '../data/plans'
import { EQUIPMENT_LABEL } from '../data/options'
import { weekdayLabel } from '../lib/date'
import { getAllPlans, getPlanTemplateOf, isBuiltInPlan } from '../lib/planCatalog'
import { duplicatePlanForEditing } from '../lib/customPlan'
import { WEEKDAY_PICKER_ORDER, recommendPlan } from '../lib/recommend'
import { getWeekProgress } from '../lib/stats'
import { Icon } from '../components/Icon'
import { PlanDetail } from '../components/PlanDetail'
import { WeekdayPickerDialog } from '../components/WeekdayPicker'
import { CustomPlanEditor } from '../components/CustomPlanEditor'

type Activation = { planId: string; initialWeekdays?: number[] }
type CustomEditorState = { planId: string | null; initialPlan?: PlanTemplate }

export function PlansScreen({
  state,
  today,
  onActivate,
  onCancelPlan,
  onGoMe,
  onSaveCustomPlan,
  onDeleteCustomPlan,
}: {
  state: AppState
  today: string
  onActivate: (planId: string, weekdays: number[]) => void
  onCancelPlan: () => void
  onGoMe: () => void
  onSaveCustomPlan: (plan: PlanTemplate) => void
  onDeleteCustomPlan: (planId: string) => void
}) {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [activation, setActivation] = useState<Activation | null>(null)
  const [customEditor, setCustomEditor] = useState<CustomEditorState | null>(null)

  const activePlan = state.activePlan
  const activeTemplate = activePlan ? getPlanTemplateOf(state, activePlan.planId) : undefined
  const allPlans = getAllPlans(state.customPlans)
  const weekProgress = getWeekProgress(state.workouts, activePlan, today)
  const recommendation = state.profile ? recommendPlan(state.profile) : null
  const recPlan = recommendation ? getPlanTemplateOf(state, recommendation.planId) : undefined
  const weekdayOrder: number[] = [...WEEKDAY_PICKER_ORDER]

  const selectedPlan = selectedPlanId ? getPlanTemplateOf(state, selectedPlanId) : undefined
  const activationPlan = activation ? getPlanTemplateOf(state, activation.planId) : undefined
  const editingPlan = customEditor
    ? customEditor.planId
      ? getPlanTemplateOf(state, customEditor.planId)
      : customEditor.initialPlan
    : undefined
  const customCount = state.customPlans?.length ?? 0
  const builtInCount = PLANS.length
  const customIds = new Set((state.customPlans ?? []).map((plan) => plan.id))

  const activeSchedule =
    activePlan && activeTemplate
      ? Object.entries(activePlan.weekdayToPlanDay)
          .filter(([, dayId]) => Boolean(dayId))
          .sort(([a], [b]) => weekdayOrder.indexOf(Number(a)) - weekdayOrder.indexOf(Number(b)))
          .map(([weekday, dayId]) => ({
            weekday: weekdayLabel(Number(weekday)),
            dayName: getPlanDay(activeTemplate, dayId as string)?.name ?? '训练',
          }))
      : []

  function openActivation(planId: string) {
    const existing =
      state.activePlan?.planId === planId
        ? Object.entries(state.activePlan.weekdayToPlanDay)
            .filter(([, dayId]) => Boolean(dayId))
            .map(([weekday]) => Number(weekday))
        : undefined
    setActivation({ planId, initialWeekdays: existing })
  }

  function confirmActivation(weekdays: number[]) {
    if (!activation) return
    onActivate(activation.planId, weekdays)
    setActivation(null)
    setSelectedPlanId(null)
  }

  function askCancelPlan() {
    if (!window.confirm('取消当前计划后，今日建议会改为按训练间隔推荐。历史记录会保留。继续吗？')) return
    onCancelPlan()
  }

  function saveCustomPlan(plan: PlanTemplate) {
    onSaveCustomPlan(plan)
    setCustomEditor(null)
    setSelectedPlanId(plan.id)
  }

  function askDeleteCustomPlan(plan: PlanTemplate) {
    if (
      !window.confirm(
        `确定删除自定义计划「${plan.name}」吗？已经记录的训练不会被删除${state.activePlan?.planId === plan.id ? '，当前计划也会取消' : ''}。`,
      )
    ) {
      return
    }
    onDeleteCustomPlan(plan.id)
    setSelectedPlanId(null)
    setActivation(null)
  }

  const detail = selectedPlan ? (
    <PlanDetail
      plan={selectedPlan}
      isActive={state.activePlan?.planId === selectedPlan.id}
      hasActivePlan={Boolean(state.activePlan)}
      isCustom={!isBuiltInPlan(selectedPlan.id)}
      onBack={() => setSelectedPlanId(null)}
      onActivateClick={() => openActivation(selectedPlan.id)}
      onEdit={() => setCustomEditor({ planId: selectedPlan.id })}
      onDelete={() => askDeleteCustomPlan(selectedPlan)}
      onDuplicate={
        isBuiltInPlan(selectedPlan.id)
          ? () => setCustomEditor({ planId: null, initialPlan: duplicatePlanForEditing(selectedPlan) })
          : undefined
      }
    />
  ) : (
    <div className="page-page plans-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">TRAINING PLANS / 计划</p>
          <h1 className="page-title">今天，知道练什么。</h1>
        </div>
      </header>

      {activePlan && activeTemplate && (
        <section className="card current-plan-card" aria-label="当前计划">
          <div className="current-plan-top">
            <p className="eyebrow">CURRENT PLAN</p>
            <span className="live-chip">
              <span className="live-dot" aria-hidden="true" /> 进行中
            </span>
          </div>
          <h2 className="current-plan-name">{activeTemplate.name}</h2>
          <div className="schedule-pills">
            {activeSchedule.map((item) => (
              <span className="schedule-pill" key={`${item.weekday}-${item.dayName}`}>
                <span>{item.weekday}</span>
                {item.dayName}
              </span>
            ))}
          </div>
          <div className="plan-progress">
            <div className="plan-progress-number">
              {weekProgress.done}
              <small> / {weekProgress.total}</small>
            </div>
            <div className="plan-progress-copy">
              <span>本周已练</span>
              <div className="progress-pips" aria-hidden="true">
                {Array.from({ length: weekProgress.total }, (_, index) => (
                  <span key={index} className={index < weekProgress.done ? 'is-done' : ''} />
                ))}
              </div>
            </div>
          </div>
          <div className="button-row">
            <button className="btn btn-secondary" type="button" onClick={() => setSelectedPlanId(activeTemplate.id)}>
              查看计划
            </button>
            <button className="btn btn-text" type="button" onClick={askCancelPlan}>
              取消当前计划
            </button>
          </div>
        </section>
      )}

      {!state.profile ? (
        <section className="card plan-prompt" aria-label="完善个人情况">
          <p className="eyebrow">PLAN SUGGESTION</p>
          <h2 className="plan-prompt-title">先让我认识你</h2>
          <p className="plan-prompt-copy">回答 4 个问题，我就能从 {builtInCount} 套内置计划里，推荐一套更适合你的。</p>
          <button className="btn btn-primary btn-block" type="button" onClick={onGoMe}>
            去「我的」设置个人情况 <Icon name="arrowRight" size={17} />
          </button>
        </section>
      ) : recommendation && recPlan && state.activePlan?.planId !== recPlan.id ? (
        <section className="card recommend-card" aria-label="计划推荐">
          <div className="recommend-head">
            <p className="eyebrow">FOR YOU / 为你推荐</p>
            <Icon name="spark" size={20} />
          </div>
          <h2 className="recommend-name">{recPlan.name}</h2>
          <p className="recommend-reason">{recommendation.reason}</p>
          <div className="recommend-meta">
            <span>{recPlan.daysPerWeek} 天 / 周</span>
            <span>{EQUIPMENT_LABEL[recPlan.equipment]}</span>
          </div>
          <div className="button-row">
            <button className="btn btn-secondary" type="button" onClick={() => setSelectedPlanId(recPlan.id)}>
              查看计划
            </button>
            <button className="btn btn-primary" type="button" onClick={() => openActivation(recPlan.id)}>
              设为当前计划
            </button>
          </div>
        </section>
      ) : null}

      <section className="plans-list-section" aria-label="全部计划">
        <div className="section-title-row">
          <h2 className="section-title">全部计划</h2>
          <span className="field-note">
            {builtInCount} 套基础{customCount > 0 ? ` · ${customCount} 套自定义` : ''}
          </span>
        </div>
        <div className="plan-list">
          {allPlans.map((plan, index) => {
            const isCurrent = state.activePlan?.planId === plan.id
            const custom = customIds.has(plan.id)
            return (
              <button
                type="button"
                key={plan.id}
                className={`card plan-list-row${isCurrent ? ' is-current' : ''}`}
                aria-label={`查看计划：${plan.name}`}
                onClick={() => setSelectedPlanId(plan.id)}
              >
                <span className="plan-row-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="plan-row-main">
                  <span className="plan-row-name">
                    {plan.name}
                    {custom && <span className="custom-tag">自定义</span>}
                    {isCurrent && <span className="current-tag">当前</span>}
                  </span>
                  <span className="plan-row-sub">
                    {plan.daysPerWeek} 天/周 · {EQUIPMENT_LABEL[plan.equipment]}
                  </span>
                </span>
                <Icon name="chevronRight" size={19} />
              </button>
            )
          })}
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-block create-plan-btn"
          onClick={() => setCustomEditor({ planId: null })}
        >
          <Icon name="plus" size={17} /> 新建自定义计划
        </button>
        <p className="fine-print plans-footnote">计划只是通用健身参考，不替代专业教练或医生；有伤病请先咨询专业人士。</p>
      </section>
    </div>
  )

  return (
    <>
      {detail}
      {activation && activationPlan && (
        <WeekdayPickerDialog
          key={`${activation.planId}-${(activation.initialWeekdays ?? []).join('-')}`}
          plan={activationPlan}
          initialWeekdays={activation.initialWeekdays}
          isReplacing={Boolean(state.activePlan)}
          onCancel={() => setActivation(null)}
          onConfirm={confirmActivation}
        />
      )}
      {customEditor && (
        <CustomPlanEditor
          key={customEditor.planId ?? editingPlan?.id ?? 'new-custom-plan'}
          initial={editingPlan}
          onSave={saveCustomPlan}
          onCancel={() => setCustomEditor(null)}
        />
      )}
    </>
  )
}
