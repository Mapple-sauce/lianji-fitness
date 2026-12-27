import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { AppState, Profile } from '../types'
import { DEFAULT_PROFILE } from '../data/options'
import { downloadTextFile } from '../lib/download'
import { exportStateFile, parseImportedState } from '../lib/storage'
import {
  MAX_REST_SECONDS,
  MIN_REST_SECONDS,
  REST_SECOND_PRESETS,
  REST_SECONDS_STEP,
  getRestSeconds,
  stepRestSeconds,
} from '../lib/rest'
import { ProfileFields } from '../components/ProfileFields'
import { Icon } from '../components/Icon'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>
}

export type Notify = (message: string, tone?: 'info' | 'success' | 'error') => void

export function MeScreen({
  state,
  onSaveProfile,
  onSaveRestSeconds,
  onImport,
  onReset,
  notify,
}: {
  state: AppState
  onSaveProfile: (profile: Profile) => void
  onSaveRestSeconds: (seconds: number) => void
  onImport: (next: AppState) => void
  onReset: () => void
  notify: Notify
}) {
  const [draft, setDraft] = useState<Profile>(state.profile ?? DEFAULT_PROFILE)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)
  const fileInput = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (state.profile) setDraft(state.profile)
  }, [state.profile])

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    setIsStandalone(Boolean(standalone))

    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstallPrompt(null)
      setIsStandalone(true)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function installNow() {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') notify('已开始安装到主屏幕', 'success')
    setInstallPrompt(null)
  }

  function saveNewProfile() {
    onSaveProfile(draft)
    notify('个人情况已保存', 'success')
  }

  function exportBackup() {
    const file = exportStateFile(state)
    downloadTextFile(file.filename, file.text)
    notify('备份文件已下载', 'success')
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const next = parseImportedState(text)
      if (!window.confirm('导入会用这个备份覆盖当前所有数据。确定继续吗？')) return
      onImport(next)
      notify('备份已导入', 'success')
    } catch (error) {
      notify(error instanceof Error ? error.message : '导入失败，文件无效', 'error')
    } finally {
      input.value = ''
    }
  }

  function resetAll() {
    if (!window.confirm('确定清空所有本地数据吗？这一步不能撤销。')) return
    onReset()
  }

  const value = state.profile ?? draft
  const restSeconds = getRestSeconds(state)

  return (
    <div className="page-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">PROFILE / 我的</p>
          <h1 className="page-title">我的训练档案</h1>
        </div>
        <span className="head-stamp" aria-hidden="true">
          记
        </span>
      </header>

      <section className="card settings-card">
        <div className="settings-card-head">
          <div>
            <p className="eyebrow">01 / 个人情况</p>
            <h2 className="section-title">让建议更像你</h2>
          </div>
          {state.profile && <span className="saved-chip"><Icon name="check" size={13} /> 已保存</span>}
        </div>
        <p className="settings-copy">
          {state.profile
            ? '改一下目标、经验或器械，计划推荐会马上更新。'
            : '先告诉我你的训练情况，我就能给出计划建议。'}
        </p>
        <ProfileFields
          value={value}
          onChange={(next) => {
            if (state.profile) onSaveProfile(next)
            else setDraft(next)
          }}
        />
        {!state.profile && (
          <button className="btn btn-primary btn-block" type="button" onClick={saveNewProfile}>
            保存个人情况
          </button>
        )}
      </section>

      <section className="card settings-card rest-settings-card" aria-label="组间休息时间">
        <div className="settings-card-head">
          <div>
            <p className="eyebrow">02 / 组间休息</p>
            <h2 className="section-title">每两组之间，歇多久？</h2>
          </div>
          <span className="rest-setting-big" aria-hidden="true">
            {restSeconds}
            <small>秒</small>
          </span>
        </div>
        <p className="settings-copy">
          训练记录页的休息按钮会使用这个默认时间；倒计时中还可以临时加 30 秒。
        </p>
        <div className="rest-setting-stepper">
          <button
            type="button"
            className="rest-step-btn"
            aria-label="组间休息减少 15 秒"
            disabled={restSeconds <= MIN_REST_SECONDS}
            onClick={() => onSaveRestSeconds(stepRestSeconds(restSeconds, -REST_SECONDS_STEP))}
          >
            −15 秒
          </button>
          <div className="rest-setting-readout">
            <span>默认休息</span>
            <strong>
              {restSeconds}
              <small>秒</small>
            </strong>
          </div>
          <button
            type="button"
            className="rest-step-btn"
            aria-label="组间休息增加 15 秒"
            disabled={restSeconds >= MAX_REST_SECONDS}
            onClick={() => onSaveRestSeconds(stepRestSeconds(restSeconds, REST_SECONDS_STEP))}
          >
            +15 秒
          </button>
        </div>
        <div className="rest-setting-presets" role="group" aria-label="快速选择组间休息时间">
          {REST_SECOND_PRESETS.map((seconds) => (
            <button
              key={seconds}
              type="button"
              className={`rest-setting-preset${restSeconds === seconds ? ' is-active' : ''}`}
              aria-pressed={restSeconds === seconds}
              onClick={() => onSaveRestSeconds(seconds)}
            >
              {seconds} 秒
            </button>
          ))}
        </div>
        <p className="fine-print">
          可调范围 {MIN_REST_SECONDS}–{MAX_REST_SECONDS} 秒；改动会立即保存，并随备份一起导出。
        </p>
      </section>

      <section className="card settings-card install-card">
        <div className="settings-card-head">
          <div>
            <p className="eyebrow">03 / 安装到手机</p>
            <h2 className="section-title">把练记放到主屏幕</h2>
          </div>
          <Icon name="download" size={24} />
        </div>
        {isStandalone ? (
          <p className="install-status"><Icon name="check" size={16} /> 你正在以已安装的 App 方式使用练记。</p>
        ) : installPrompt ? (
          <>
            <p className="settings-copy">安装后从主屏幕直接打开，即使没有网络也能使用。</p>
            <button className="btn btn-primary btn-block" type="button" onClick={installNow}>
              <Icon name="download" size={18} /> 安装应用
            </button>
          </>
        ) : (
          <>
            <p className="settings-copy">用 Android Chrome 打开这个页面，然后：</p>
            <ol className="install-steps">
              <li>点浏览器右上角 <strong>⋮</strong> 菜单</li>
              <li>选择 <strong>「安装应用」</strong> 或 <strong>「添加到主屏幕」</strong></li>
              <li>回到桌面，点「练记」图标打开</li>
            </ol>
            <p className="fine-print">只有 HTTPS 地址才能安装和离线使用。</p>
          </>
        )}
      </section>

      <section className="card settings-card">
        <div className="settings-card-head">
          <div>
            <p className="eyebrow">04 / 数据备份</p>
            <h2 className="section-title">数据只在你这一台手机</h2>
          </div>
          <Icon name="upload" size={24} />
        </div>
        <p className="settings-copy">
          不需要账号，也不上传云端。换手机前请先导出备份，清理浏览器数据前也记得先导出。
        </p>
        <div className="button-row">
          <button className="btn btn-secondary" type="button" onClick={exportBackup}>
            <Icon name="download" size={17} /> 导出备份
          </button>
          <button className="btn btn-secondary" type="button" onClick={() => fileInput.current?.click()}>
            <Icon name="upload" size={17} /> 导入备份
          </button>
          <input
            ref={fileInput}
            className="visually-hidden"
            type="file"
            accept="application/json,.json"
            aria-label="选择备份文件"
            onChange={importBackup}
          />
        </div>
        <p className="fine-print">导出文件是 JSON，请自己保存到安全的地方。</p>
      </section>

      <section className="card settings-card">
        <div className="settings-card-head">
          <div>
            <p className="eyebrow">05 / 关于</p>
            <h2 className="section-title">练记 · 版本 1.5</h2>
          </div>
        </div>
        <p className="settings-copy">
          把每一次训练，记成看得见的进步。无广告、无订阅、无登录；所有训练数据仅保存在本机。
        </p>
        <button className="btn btn-danger-ghost btn-block" type="button" onClick={resetAll}>
          <Icon name="trash" size={17} /> 清空所有数据
        </button>
      </section>
    </div>
  )
}
