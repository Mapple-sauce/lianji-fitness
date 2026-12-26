import { useMemo, useState } from 'react'
import type { PlanTemplate, Profile } from '../types'
import { DEFAULT_PROFILE, EQUIPMENT_LABEL } from '../data/options'
import { PLANS, PLAN_BY_ID } from '../data/plans'
import { recommendPlan } from '../lib/recommend'
import { ProfileFields } from '../components/ProfileFields'
import { WeekdaySelect } from '../components/WeekdaySelect'
import { Icon } from '../components/Icon'
import { Wordmark } from '../components/Wordmark'

type Stage = 'welcome' | 'questions' | 'recommend' | 'days'

const PREVIEW_DAYS = [
  { n: 1, marks: [] as string[] },
  { n: 2, marks: ['胸'] },
  { n: 3, marks: [] as string[] },
  { n: 4, marks: ['背', '臂'] },
  { n: 5, marks: [] as string[] },
  { n: 6, marks: ['腿'] },
  { n: 7, marks: [] as string[] },
]

function LedgerPreview() {
  return (
    <div className="ledger-preview" aria-hidden="true">
      <div className="ledger-preview-top">
        <span>DEC / 2026</span>
        <span>WEEK 52</span>
      </div>
      <div className="ledger-preview-grid">
        {PREVIEW_DAYS.map((day) => (
          <div key={day.n} className={`ledger-preview-day${day.marks.includes('胸') ? ' has-mark' : ''}`}>
            <span>{day.n}</span>
            <div className="ledger-preview-marks">
              {day.marks.map((m) => (
                <i key={m} className={`preview-mark preview-${m}`}>
                  {m}
                </i>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="ledger-preview-foot">
        <span className="preview-dot" />
        <span>每一次，都算数。</span>
        <span className="preview-stamp">练</span>
      </div>
    </div>
  )
}

function recPlanOf(profile: Profile): PlanTemplate {
  return PLAN_BY_ID[recommendPlan(profile).planId]
}

export function Onboarding({
  onSkip,
  onComplete,
}: {
  today: string
  onSkip: () => void
  onComplete: (profile: Profile, activation?: { planId: string; weekdays: number[] }) => void
}) {
  const [stage, setStage] = useState<Stage>('welcome')
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE)
  const [weekdays, setWeekdays] = useState<number[]>([])

  const recommendation = useMemo(() => recommendPlan(profile), [profile])
  const plan = useMemo(() => recPlanOf(profile), [profile])
  const validWeekdays = weekdays.length >= 2 && weekdays.length <= plan.days.length

  function openDays() {
    setWeekdays([...plan.recommendedWeekdays])
    setStage('days')
  }

  return (
    <main className="onboarding">
      {stage === 'welcome' && (
        <div className="onboarding-inner">
          <header className="onboarding-mast">
            <Wordmark />
            <span className="eyebrow">NO ADS · NO PAYWALL</span>
          </header>

          <section className="onboarding-hero">
            <p className="eyebrow">YOUR TRAINING, YOUR RECORD</p>
            <h1 className="onboarding-title">
              把每一次训练，
              <br />
              <em>记成看得见的进步。</em>
            </h1>
            <p className="onboarding-lead">
              日历记部位、快速记组次、选一套适合自己的计划。没有广告，也没有付费墙。
            </p>
          </section>

          <LedgerPreview />

          <div className="onboarding-points">
            <div className="onboarding-point">
              <span className="point-no">01</span>
              <p>
                <strong>日历一眼看</strong>
                <small>哪天练了哪个部位，都有迹可循</small>
              </p>
            </div>
            <div className="onboarding-point">
              <span className="point-no">02</span>
              <p>
                <strong>计划带着练</strong>
                <small>今天练什么，打开就知道</small>
              </p>
            </div>
            <div className="onboarding-point">
              <span className="point-no">03</span>
              <p>
                <strong>数据留在自己手机</strong>
                <small>不用注册，随时可以导出备份</small>
              </p>
            </div>
          </div>

          <div className="onboarding-actions">
            <button className="btn btn-primary btn-block btn-lg" type="button" onClick={() => setStage('questions')}>
              开始设置 <Icon name="arrowRight" size={18} />
            </button>
            <button className="btn btn-text btn-block" type="button" onClick={onSkip}>
              暂时跳过，先看看
            </button>
          </div>
        </div>
      )}

      {stage === 'questions' && (
        <div className="onboarding-inner">
          <header className="onboarding-mast">
            <Wordmark />
            <button className="icon-btn" type="button" aria-label="返回欢迎页" onClick={() => setStage('welcome')}>
              <Icon name="chevronLeft" size={20} />
            </button>
          </header>
          <div className="onboarding-progress">
            <span>STEP 1 / 2</span>
            <span>了解你</span>
          </div>
          <h1 className="onboarding-title onboarding-title-sm">
            先了解你，
            <br />
            <em>再给建议。</em>
          </h1>
          <p className="onboarding-lead">
            回答 4 个问题，我从 {PLANS.length} 套计划里挑一套适合你的。之后都可以在「我的」里修改。
          </p>

          <ProfileFields value={profile} onChange={setProfile} />

          <button
            className="btn btn-primary btn-block btn-lg onboarding-submit"
            type="button"
            onClick={() => setStage('recommend')}
          >
            看我的计划建议 <Icon name="arrowRight" size={18} />
          </button>
          <p className="fine-print">建议只是通用健身参考，不替代专业教练或医生。</p>
        </div>
      )}

      {stage === 'recommend' && (
        <div className="onboarding-inner">
          <header className="onboarding-mast">
            <Wordmark />
            <button className="icon-btn" type="button" aria-label="返回修改答案" onClick={() => setStage('questions')}>
              <Icon name="chevronLeft" size={20} />
            </button>
          </header>
          <div className="onboarding-progress">
            <span>STEP 2 / 2</span>
            <span>你的计划建议</span>
          </div>
          <p className="eyebrow">A PLAN FOR YOU</p>
          <h1 className="onboarding-title onboarding-title-sm">{plan.name}</h1>
          <p className="onboarding-lead">{recommendation.reason}</p>
          <div className="recommend-meta">
            <span>{plan.daysPerWeek} 天 / 周</span>
            <span>{EQUIPMENT_LABEL[plan.equipment]}</span>
            <span>约 45–60 分钟</span>
          </div>
          <section className="recommend-plan-card">
            <p className="plan-description">{plan.description}</p>
            <ul className="recommend-day-list">
              {plan.days.map((day) => (
                <li key={day.id}>
                  <strong>{day.name}</strong>
                  <span>{day.exercises.length} 个动作</span>
                </li>
              ))}
            </ul>
          </section>
          <div className="onboarding-actions">
            <button className="btn btn-primary btn-block btn-lg" type="button" onClick={openDays}>
              使用这个计划 <Icon name="check" size={18} />
            </button>
            <button className="btn btn-secondary btn-block" type="button" onClick={() => onComplete(profile)}>
              再看看其他计划
            </button>
          </div>
        </div>
      )}

      {stage === 'days' && (
        <div className="onboarding-inner">
          <header className="onboarding-mast">
            <Wordmark />
            <button className="icon-btn" type="button" aria-label="返回计划建议" onClick={() => setStage('recommend')}>
              <Icon name="chevronLeft" size={20} />
            </button>
          </header>
          <p className="eyebrow">FINAL STEP</p>
          <h1 className="onboarding-title onboarding-title-sm">
            把 {plan.name}
            <br />
            <em>放进你的一周。</em>
          </h1>
          <p className="onboarding-lead">
            这套计划有 {plan.days.length} 个训练日。选 2 到 {plan.days.length} 天，按周一到周日的顺序排进计划。
          </p>
          <section className="card weekday-card">
            <WeekdaySelect template={plan} selected={weekdays} onChange={setWeekdays} />
          </section>
          <div className="onboarding-actions">
            <button
              className="btn btn-primary btn-block btn-lg"
              type="button"
              disabled={!validWeekdays}
              onClick={() => onComplete(profile, { planId: plan.id, weekdays })}
            >
              开始练 <Icon name="arrowRight" size={18} />
            </button>
            <button className="btn btn-text btn-block" type="button" onClick={() => onComplete(profile)}>
              暂时不用计划，先进日历
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
