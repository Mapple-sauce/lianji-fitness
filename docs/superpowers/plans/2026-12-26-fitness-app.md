# 练记 Fitness PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现一个中文、无广告、数据存本机的 Android 可安装 PWA「练记」，用日历记录每天训练部位，并按计划训练、获得简单建议、查看肌群统计。

**Architecture:** React + Vite + TypeScript 的单页应用。纯函数模块负责本地日期、统计、建议与存储；React 页面负责四个底部标签（日历 / 计划 / 统计 / 我的）和全屏编辑层。数据只存在 `localStorage`，由 `vite-plugin-pwa` 预缓存应用壳实现离线。无后端、无账号、无第三方统计或广告。

**Tech Stack:** React, TypeScript, Vite, `vite-plugin-pwa`, `vitest`, Playwright (mobile viewport verification).

**Spec:** `docs/superpowers/specs/2026-12-25-fitness-app-design.md`

## Global Constraints

- Android Chrome 为主要目标；手机竖屏 360–430px 宽，无横向滚动。
- 中文界面；品牌名「练记」；无广告、无订阅、无登录、无网络请求业务数据。
- 所有日期用本地日期字符串 `YYYY-MM-DD`；不要用 `new Date('YYYY-MM-DD')`（会按 UTC 解析）。
- 不能保存未来日期的训练；日期选择器最大为今天。
- 数据：`localStorage` key `fitness-record:v1`；`schemaVersion: 1`；损坏数据不能静默覆盖，必须显示恢复界面。
- 部位词表固定为：`chest, back, shoulders, arms, legs, glutes, core, cardio, full_body`，显示名分别为 胸、背、肩、手臂、腿、臀、核心、有氧、全身。
- 5 套计划模板，无额外变体；模板天数 3/4 天。计划激活时可选 2～模板天数个星期，映射到前 N 个计划日；`startedOn` 是激活当天。
- 第一版不做：自定义计划/动作、休息计时器、RPE/超级组、PR/1RM 图表、云同步、账号、AI 教练、iOS 专用适配、APK。

## Review Focus

1. **本地日期跨天/跨月/跨年/周一为周首**：日历格、本周统计、`daysBetween`、计划星期映射都必须按本地日期，不能因 UTC 偏移错一天。
2. **损坏或旧版 localStorage / 导入错误 JSON**：不能覆盖或丢掉原数据；显示错误与导出原文/清空的出路；导入必须整体校验，失败保持原状态。
3. **用户只填一部分训练（只选部位、或动作无重量/0 重量、自重、只有 1 组）**：保存规则和统计既不崩溃也不虚报；空白次数或非数字必须拒绝。
4. **跨周/更换计划/**`startedOn` 边界**：计划标记与「本周已练」不得把激活前或旧计划的训练算进去；选少于模板天数的星期不得 500 或没有分母。
5. **PWA 离线与安装**：首次在线加载后断网应能打开；manifest 必须有 192/512 图标、standalone、start_url；资源只从同源加载。

---

### Task 1: Scaffold + date utilities

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts`
- Create: `src/lib/date.ts`, `src/lib/date.test.ts`
- Create: `src/types.ts`
- Test: `src/lib/date.test.ts`

**Interfaces:**
- Produces: `todayKey(now?: Date): string`, `toDateKey(d: Date): string`, `parseDateKey(key: string): Date`, `isDateKey(v: unknown): v is string`, `addDays(key: string, n: number): string`, `daysBetween(from: string, to: string): number`, `weekdayOf(key: string): number` (0=Sunday), `startOfWeek(key: string): string` (Monday), `endOfWeek(key: string): string`, `startOfMonth(key: string): string`, `endOfMonth(key: string): string`, `monthGrid(anchorKey: string): string[]` (42 keys, Monday first), `formatMonthTitle(key: string): string`, `formatDateTitle(key: string): string`, `formatShortDate(key: string): string`, `weekdayLabel(n: number): string`.
- Produces in `src/types.ts`: `BodyPart`, `Goal`, `Experience`, `Equipment`, `Profile`, `WorkoutSet`, `WorkoutExercise`, `Workout`, `ActivePlan`, `AppState`, `Exercise`, `PlanDay`, `PlanExercise`, `PlanTemplate`, `Tab = 'calendar' | 'plans' | 'stats' | 'me'`.

- [ ] **Step 1: Create package files and install deps**

`package.json` scripts: `"dev": "vite --host 127.0.0.1"`, `"build": "tsc --noEmit && vite build"`, `"preview": "vite preview --host 127.0.0.1"`, `"test": "vitest run"`.
Deps: `react`, `react-dom`; devDeps: `typescript`, `vite`, `@vitejs/plugin-react`, `vite-plugin-pwa`, `vitest`, `@types/react`, `@types/react-dom`, `@types/node`. Try `@fontsource/barlow-condensed` and `@fontsource/ibm-plex-mono` for numeric/label typography; if npm unavailable skip and use system fallback.
`vite.config.ts` starts with `defineConfig({ plugins: [react(), VitePWA(...)] })`; manifest: name `练记 — 健身记录`, short_name `练记`, display `standalone`, start_url `/`, scope `/`, theme_color `#F4EFE4`, background_color `#F4EFE4`, icons 192/512 + maskable 512. `registerType: 'autoUpdate'`.
`index.html`: `<html lang="zh-CN">`, viewport `width=device-width, initial-scale=1, viewport-fit=cover`, theme-color meta, title `练记`.

- [ ] **Step 2: Write failing date tests** (`src/lib/date.test.ts`)

Assert at least:
```ts
expect(toDateKey(new Date(2026, 11, 25))).toBe('2026-12-25')
expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
expect(daysBetween('2026-12-22', '2026-12-25')).toBe(3)
expect(weekdayOf('2026-12-25')).toBe(5)       // Friday
expect(startOfWeek('2026-12-25')).toBe('2026-12-21')
expect(endOfWeek('2026-12-25')).toBe('2026-12-27')
expect(startOfWeek('2026-12-27')).toBe('2026-12-21') // Sunday belongs to previous Monday week
expect(startOfMonth('2026-12-25')).toBe('2026-12-01')
expect(endOfMonth('2026-02-10')).toBe('2026-02-28')
const grid = monthGrid('2026-12-01'); expect(grid).toHaveLength(42); expect(weekdayOf(grid[0])).toBe(1); expect(grid).toContain('2026-12-25')
expect(isDateKey('2026-02-30')).toBe(false)
expect(parseDateKey('2026-12-25').getDate()).toBe(25)
```

- [ ] **Step 3: Run tests; expect FAIL (module missing).** Command: `npm test -- --run src/lib/date.test.ts`.

- [ ] **Step 4: Implement `src/types.ts` and `src/lib/date.ts`**.
  Use local `new Date(y, m-1, d)` in `parseDateKey`, format with padStart(2,'0'). `daysBetween` can use `Date.UTC(y, m-1, d)` to avoid DST. `startOfWeek` moves back to Monday (`(weekday+6)%7`). `monthGrid` starts from Monday of the week containing the 1st and returns 42 consecutive local keys. Formatting: `2026 年 12 月`, `12 月 25 日 · 周四`, `12 月 27 日 · 周日`. `weekdayLabel(0..6)` = 周日,周一,…,周六.

- [ ] **Step 5: Add minimal `App.tsx` / `main.tsx`, run `npm test` and `npm run build` → PASS.**
- [ ] **Step 6: Commit** `chore: scaffold vite react pwa and date helpers`.

---

### Task 2: Seed data + plan recommendation + progression hint

**Files:**
- Create: `src/data/bodyParts.ts`, `src/data/exercises.ts`, `src/data/plans.ts`, `src/lib/recommend.ts`
- Test: `src/data/data.test.ts`, `src/lib/recommend.test.ts`

**Interfaces:**
- `bodyParts.ts`: `BODY_PARTS: { id: BodyPart; label: string; short: string; color: string }[]` (9 entries in design order; short labels 胸背肩臂腿臀核氧全); `BODY_PART_BY_ID`; `CORE_PARTS: BodyPart[] = ['chest','back','shoulders','arms','legs','glutes','core']`.
- `exercises.ts`: `EXERCISES: Exercise[]` (30–50), `EXERCISE_BY_ID: Record<string, Exercise>`. Each `Exercise` has `id`, `name`, `primaryBodyPart`, `equipment` (`barbell|dumbbell|machine|bodyweight|other`), `cue`. Cover 胸/背/肩/手臂/腿/臀/核心 + 有氧/全身各至少 1 个。
- `plans.ts`: `PLANS: PlanTemplate[]` exactly 5:
  `beginner-fullbody`（新手全身入门，gym，3 天，周一/三/五）、`upper-lower`（上下肢分化，gym，4 天，周一/二/四/五）、`push-pull-legs`（推拉腿，gym，3 天，周一/三/五）、`home-dumbbell`（居家哑铃，dumbbells，3 天，周一/三/五）、`bodyweight-basic`（自重入门，bodyweight，3 天，周一/三/五）。`PLAN_BY_ID`, `getPlanDay(template, dayId)`, `lastPerformanceSummary(sets)` → `'40kg × 8、8、7'` or `'自重 × 10、10'`.
  Every plan: `days.length === daysPerWeek`, `recommendedWeekdays.length === daysPerWeek`, days have `id`, `name`, `focusBodyParts`, `exercises[{exerciseId, sets, repMin, repMax}]`; every exerciseId exists; repMin ≤ repMax; exercise primary parts are consistent with focus.
- `recommend.ts`: `recommendPlan(profile: Profile): { planId: string; reason: string }`; mapping per spec §5.3: bodyweight→`bodyweight-basic`, dumbbells→`home-dumbbell`, gym≤3→`beginner-fullbody`, gym=4→`upper-lower`, gym≥5→`push-pull-legs`. `getProgressionHint(last: WorkoutExercise | undefined, target: PlanExercise | undefined): string | null` → exact message `上次已达标，下次可尝试 +2.5 kg，或保持重量加 1 次。` only when last exists, `last.sets.length >= target.sets`, and every rep `>= target.repMax`; else null.

- [ ] **Step 1: Write `data.test.ts`** asserting: 5 plans; all ids unique; daysPerWeek matches days length & recommended weekdays length; every exerciseId resolves; each plan covers at least its days' focus parts by primaryBodyPart; 9 body parts; exercises > 30.
- [ ] **Step 2: Write `recommend.test.ts`** covering the 5 mapping branches (gym days 2/3 → beginner, 4 → upper-lower, 5 → push-pull-legs; dumbbells; bodyweight) and progression hint: all sets hit repMax with enough sets → message; one rep below → null; too few sets → null; undefined → null.
- [ ] **Step 3: Run tests; expect FAIL.**
- [ ] **Step 4: Implement data + recommend.** Exercise seed content in Chinese; no remote images. Plan details should be plausible beginner/intermediate programs using only seeded IDs.
- [ ] **Step 5: `npm test` & `npm run build` → PASS.**
- [ ] **Step 6: Commit** `feat: add exercise library, plan templates and recommendations`.

---

### Task 3: Stats + today suggestion + week progress

**Files:**
- Create: `src/lib/stats.ts`, `src/lib/suggestions.ts`
- Test: `src/lib/stats.test.ts`, `src/lib/suggestions.test.ts`

**Interfaces (stats.ts):**
- `PeriodSummary { workoutCount; trainingDays; totalSets; totalVolume }`
- `summarizeWorkouts(workouts: Workout[], start: string, end: string): PeriodSummary` — inclusive; count workouts in `[start,end]`, distinct dates, total sets, total volume Σ(reps × (weightKg ?? 0)).
- `bodyPartSetCounts(workouts, start, end): Record<BodyPart, number>` — each set of an exercise goes to its exercise's `primaryBodyPart` via `EXERCISE_BY_ID`; unknown ID skipped; all 9 keys initialized to 0.
- `getWeekProgress(workouts, activePlan: ActivePlan | null, today: string): { done: number; total: number }` — `total` = number of keys in `weekdayToPlanDay`; window from `max(startOfWeek(today), startedOn)` to today; count distinct dates with ≥1 workout whose weekday is mapped. Null plan → `{done:0,total:0}`.
- `getLastExerciseEntry(workouts, exerciseId, beforeDate): WorkoutExercise | undefined` — most recent record with `date < beforeDate` containing the exercise (ties: latest `updatedAt`); searched sets.
- `getLastBodyPartDate(workouts, part, upTo): string | undefined` — latest date ≤ `upTo` where any workout `bodyParts` includes part.

**Interfaces (suggestions.ts):**
- `getPlanDayForDate(activePlan, date): { plan: PlanTemplate; day: PlanDay } | null` — only if activePlan, date ≥ startedOn, and weekday mapped to valid day of plan.
- `getNextPlanDay(activePlan, afterDate): { date: string; day: PlanDay } | null` — nearest date strictly after afterDate with a mapped weekday.
- `TodaySuggestion` union (kind: plan / rest / gap / dense / empty). `getTodaySuggestion(state: AppState, today: string): TodaySuggestion`:
   1. date has scheduled plan day → `{kind:'plan', planId, planDayId, title:'今日计划', detail:`${plan.name} · ${day.name}`, done: workouts.some(w=>w.date===today)}`
   2. active plan but rest day → `{kind:'rest', title:'今天是休息日', detail: next ? `下次训练：${formatShortDate(next.date)} · ${next.day.name}` : '当前计划还没有安排训练日', nextDate?, nextDayId?}`
   3. no active plan (or before startedOn) and workouts exist → among CORE_PARTS choose latest-trained; never trained first (in CORE_PARTS order) → `{kind:'gap', bodyPart, neverTrained:true, days:0, title:`还没练过${label}`, detail:`今天可以从${label}开始。`}`; else gap = daysBetween(lastDate,today); if max gap >= 2 → `{kind:'gap', bodyPart, neverTrained:false, days:gap, title:`距上次练${label}已 ${gap} 天`, detail:`今天可以练${label}。`}` else `{kind:'dense', title:'最近练得比较密', detail:'今天建议休息或做轻松活动。'}`.
   4. no plan & no workouts → `{kind:'empty', title:'还没有训练记录', detail:'可以先选一套新手全身计划开始。'}`.

- [ ] **Step 1: Write failing tests** with small fixture workouts (two dates, multiple sets, weights incl. null, an unknown exercise id) and a fixture active plan (weekday map). Assert exact volumes: e.g. sets `[10kg×5, null×10, 20kg×3]` gives volume 110; totalSets 3. Assert planned completion counts distinct dates, ignores dates before `startedOn`, ignores non-plan weekdays, and handles rest weekdays. Assert each suggestion kind and exact title/substrings/done flag; Monday-Sunday boundary; never-trained preference; densest gap chosen; no plan + records. Test `getNextPlanDay` across Sunday→Monday.
- [ ] **Step 2: Run tests; expect FAIL.**
- [ ] **Step 3: Implement stats.ts + suggestions.ts.**
- [ ] **Step 4: `npm test` & `npm run build` → PASS.**
- [ ] **Step 5: Commit** `feat: stats, week progress and today suggestions`.

---

### Task 4: Persistence, validation, export/import

**Files:**
- Create: `src/lib/storage.ts`
- Test: `src/lib/storage.test.ts`

**Interfaces:**
- `STORAGE_KEY = 'fitness-record:v1'`
- `createInitialState(): AppState` → `{schemaVersion:1, onboardingDone:false, profile:null, workouts:[], activePlan:null}`.
- `type StateLoadResult = { ok: true; state: AppState } | { ok: false; raw: string | null; error: string }`
- `loadStoredState(storage: Pick<Storage,'getItem'>): StateLoadResult` — missing → initial state ok; invalid JSON or invalid shape → `{ok:false, raw, error}`; must not modify storage.
- `saveState(storage, state): void`
- `validateState(value: unknown): AppState` (throws Error with Chinese message on bad shape); date keys valid; `workouts[].date` not in future relative to `todayKey()`; body parts valid; `reps` integer ≥ 1, `weightKg` null or finite ≥ 0; `sets` non-empty for each exercise log; array `exercises` may be empty if bodyParts non-empty; duration if present finite ≥ 0; activePlan planId exists, startedOn valid date, weekday keys 0–6 values are real day ids for that plan; at most 7 mapping keys and shape consistent.
- `parseImportedState(text: string): AppState` (uses validateState; invalid → throw Chinese error)
- `serializeState(state): string` — JSON with 2-space indent + newline; includes `schemaVersion`, `exportedAt`? — `exportStateFile(state)` returns `{ filename: 'fitness-backup-YYYY-MM-DD.json', text }`; exported top-level may add `exportedAt` but import accepts base AppState. Simpler: exported = `{...state, exportedAt: ISO}`; validator ignores extra.
- `clearStoredState(storage)`.

- [ ] **Step 1: Write failing tests** using a `memoryStorage` mock: initial; roundtrip; corrupted JSON returns ok:false raw; wrong schemaVersion/body part string/bad date/negative weight/no sets rejected; future date rejected; minimal valid with profile null and onboardingDone true passes; import invalid leaves caller's existing state untouched (test is pure); `exportStateFile` filename & roundtrip via parseImportedState.
- [ ] **Step 2: Run tests; expect FAIL.**
- [ ] **Step 3: Implement storage.ts.** Use type guards; error messages user-friendly Chinese.
- [ ] **Step 4: `npm test` & `npm run build` → PASS.**
- [ ] **Step 5: Commit** `feat: local persistence, validation and backup files`.

---

### Task 5: App shell, tab navigation, onboarding, profile page

**Files:**
- Create: `src/App.tsx`, `src/components/Icon.tsx`, `src/components/BottomNav.tsx`, `src/components/ProfileFields.tsx`, `src/screens/Onboarding.tsx`, `src/screens/MeScreen.tsx`
- Create: `src/hooks/useAppState.ts` (if convenient), `src/styles.css` (design tokens shared here)
- Modify: `src/main.tsx`

**Interfaces:**
- `App` boot: `loadStoredState(window.localStorage)`; if `ok:false` render **corrupt-data recovery screen** with raw JSON text preview, `下载原始数据` (Blob) and `清空数据` (confirm; then show onboarding). If ok: state in React state; every state change `saveState` guarded by try/catch showing a non-blocking error toast. On `!state.onboardingDone` render `<Onboarding .../>` full screen. Otherwise show active tab content + `<BottomNav>`.
- Tabs: `calendar | plans | stats | me`; use a small `Icon` SVG set (calendar, plans/book, stats/bars, me/user, plus, chevron-left/right, check, close, trash, download, upload, arrow-right, spark/star); all decorative `aria-hidden`.
- `Onboarding` props: `{ onSkip(): void; onComplete(profile: Profile, activate?: { planId: string; weekdays: number[] }): void; today: string }`. Stages: welcome (buttons `开始设置`, `暂时跳过，先看看`) → 4 questions (goal/experience/daysPerWeek/equipment; defaults health/new/3/bodyweight) → recommendation (uses `recommendPlan`, shows reason and buttons `使用这个计划`, `再看看其他计划`). Clicking use shows weekday picker (default recommended weekdays; min 2 max plan days; require valid count) and on confirm calls `onComplete(profile, {planId, weekdays})`; clicking 再看看 calls `onComplete(profile, undefined)` and App sets tab `plans`. Skip sets onboardingDone true, profile null, tab calendar. No more than one question per screen section; accessible labels; 44px targets.
- `MeScreen` props include state, `setState`, `today`. Sections: profile editor (same 4 choices; if profile null show setup prompt + default form; save button writes profile), install card (use `beforeinstallprompt`; `安装到主屏幕` shows prompt; otherwise Android Chrome steps), backup (export download; import file input → parseImportedState → confirm overwrite → setState; errors show message), clear data (confirm → clearStoredState + state reset), about. App installed display detection via matchMedia is optional.
- Styling direction: warm paper + deep ink + vermilion accent; editorial training-ledger look. Headings in Noto Serif SC / Songti fallback, numerics in Barlow Condensed, small labels in IBM Plex Mono. Must look deliberate on 360px wide; bottom nav fixed within app column with safe-area padding.

- [ ] **Step 1: Implement Icon, BottomNav, shared styles/design tokens.**
- [ ] **Step 2: Implement useAppState/App boot + corrupt data screen + tab switching.**
- [ ] **Step 3: Implement Onboarding + ProfileFields + MeScreen with export/import/clear.**
- [ ] **Step 4: `npm run build` passes; manually serve and smoke test.**
- [ ] **Step 5: Commit** `feat: app shell, onboarding and personal settings`.

---

### Task 6: Calendar + workout editor + exercise picker

**Files:**
- Create: `src/screens/CalendarScreen.tsx`, `src/components/WorkoutEditor.tsx`, `src/components/ExercisePicker.tsx`, `src/components/ConfirmDialog.tsx` (if used), `src/lib/workoutDraft.ts` (build prefilled workout/draft helpers)
- Test: `src/lib/workoutDraft.test.ts`

**Interfaces:**
- `workoutDraft.ts`:
  - `emptyWorkoutDraft(date: string): WorkoutDraft`
  - `type WorkoutDraft = { id: string; date: string; bodyParts: BodyPart[]; exercises: WorkoutExercise[]; durationMin?: number; notes?: string; planDayId?: string; createdAt: string; updatedAt: string }` (basically Workout)
  - `draftFromWorkout(w: Workout): WorkoutDraft` (deep copy)
  - `setFromPlan(planId, planDayId, date, workouts, existing?): WorkoutDraft` — prefill exercises from plan day targets; use last record values when available; include valid `planDayId`.
  - `draftWithExercise(draft, exerciseId, workouts, planTarget?): WorkoutDraft` — adds exercise, auto-adds primary body part; sets from last record if exists else plan target sets×repMin else default 3×10 weight null.
  - `validateWorkoutDraft(draft, today): string[]` errors.
  - `summaryForSets(sets): string` or use `lastPerformanceSummary`.
- `CalendarScreen` props: state, today, `onSaveWorkout(w: Workout)`, `onDeleteWorkout(id)`, `onTab(tab)`, `onOpenSettings()`. Local state: month anchor, selected date. Shows hero "TODAY'S NOTE / 今日建议" card from `getTodaySuggestion`. Shows month title, prev/next/today buttons, 7-col Monday-first grid from `monthGrid`, each day shows number, up to 3 short bodypart marks or `+N`, planned circle, selected/today states. Selected date detail: all workouts that date with bodypart chips, exercise summary lines (`lastPerformanceSummary`), duration/notes; edit button opens editor; new record button if date ≤ today; future dates disabled; scheduled plan day shown. `onDeleteWorkout` etc.
- `WorkoutEditor` props: draft initial, workouts, today, onSave, onDelete, onClose. Full-screen overlay (`role=dialog` + back button). Fields per design: date (input type=date max=today), body part toggle chips, exercise cards with previous summary + set rows (weight number input optional, reps numeric, remove set), add set, add exercise opens picker, remove exercise, duration, notes, save/delete. Validation errors inline/toast; disable Save while invalid? Show messages.
- `ExercisePicker` props: `{ selectedIds: string[]; onPick(id); onClose() }`. Search input; part filter chips; list rows show name + part + equipment; disable already-selected; empty state.
- On plan-generated draft, display progression hint using `getProgressionHint(last, target)` for that plan day.
- Calendar behavior per spec: default selected today; can select past/future; future selection shows plan if any and "未来日期不能记录"; plan day circles only date ≥ startedOn.

- [ ] **Step 1: Write `workoutDraft.test.ts`** for: empty draft; adding exercise from no history gives 3×10 with null weight; adding matching last record clones its sets; adding from plan target without history uses target sets/reps; plan prefill includes planDayId and adds all daily exercises/body parts; adding exercise auto-adds primary part; validate rejects future date, zero parts and no exercises, reps 0; validates minimal bodypart-only workout.
- [ ] **Step 2: Run tests → FAIL.**
- [ ] **Step 3: Implement `workoutDraft.ts` → tests PASS.**
- [ ] **Step 4: Implement ExercisePicker, WorkoutEditor, CalendarScreen; connect App.**
- [ ] **Step 5: `npm test` & `npm run build` → PASS.**
- [ ] **Step 6: Commit** `feat: calendar, workout editing and exercise picker`.

---

### Task 7: Plans + Stats screens

**Files:**
- Create: `src/screens/PlansScreen.tsx`, `src/components/PlanDetail.tsx`, `src/components/WeekdayPicker.tsx`, `src/screens/StatsScreen.tsx`
- Modify: `src/App.tsx`
- Test: `src/lib/planActivation.test.ts` (or inside `recommend.test.ts`) for `buildWeekdayMap`.

**Interfaces:**
- `buildWeekdayMap(template, selectedWeekdays: number[]): Partial<Record<'0'..'6', string>>` exported from `src/lib/recommend.ts`:
  sort selected by Monday-first order `[1,2,3,4,5,6,0]`; require 2..template.days.length; map i-th selected → template.days[i].id, key = String(weekday). Invalid → throw Error.
- `PlansScreen` props: state, today, onActivate(planId, weekdays), onCancelPlan, onStartPlanDay(planId, dayId), onGoProfile.
  - If no profile: show prompt button `去「我的」设置个人情况`.
  - Recommendation card from `recommendPlan(profile)` with plan name, reason, buttons to view detail/activate.
  - Current plan card (if active) with name, schedule weekday names, `getWeekProgress().done/total`, button view detail / cancel plan.
  - Full list of 5 PLANS with summary and detail action.
  - PlanDetail overlay: name, description, weekly routine (recommended days but exact scheduled if active), each day's exercises with sets×rep range and names; `设为当前计划`/`更换为这个计划` opens WeekdayPicker; close/back.
  - WeekdayPicker dialog: seven weekday toggle buttons in Monday-first order; default `recommendedWeekdays`; enforce 2..days.length; preview plan day mapping; confirm calls `onActivate(planId, selected)`. Visible cancel.
  - On activation, App sets `activePlan={planId, startedOn:today, weekdayToPlanDay:buildWeekdayMap(...)}`. If existing plan, just replace (startedOn reset today). Cancel plan sets null. Toast feedback.
- `StatsScreen` props: state, today. Local period `'week'|'month'`; range via `startOfWeek/endOfWeek` or `startOfMonth/endOfMonth`. Summary from `summarizeWorkouts`, part counts from `bodyPartSetCounts` sorted desc; horizontal bars width relative to max; labels; note about part-only records not in set counts. Empty state with button to calendar.
- Visuals consistent with the ledger design.

- [ ] **Step 1: Add buildWeekdayMap tests** (Monday-first sorting incl. Sunday last; invalid count throws; maps correct ids).
- [ ] **Step 2: Implement buildWeekdayMap and test PASS.**
- [ ] **Step 3: Implement PlanDetail/WeekdayPicker/PlansScreen, wire App activation/cancel.**
- [ ] **Step 4: Implement StatsScreen with week/month toggles.**
- [ ] **Step 5: `npm test` & `npm run build` → PASS.**
- [ ] **Step 6: Commit** `feat: plans, activation flow and statistics screens`.

---

### Task 8: PWA assets, mobile E2E verification, docs

**Files:**
- Create: `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `favicon.svg` (generate with a small Node/Pillow script in workspace, not committed scripts unless useful)
- Create: `README.md` (run, build, install on Android Chrome, data notes)
- Create: `docs/superpowers/plans/2026-12-26-fitness-app.md` (this file)
- Optionally: Playwright verification script in `scripts/e2e-check.mjs` (not part of app bundle)

- [ ] **Step 1: Generate icons** — deep ink square with orange sun and cream barbell/mark; verify dimensions with Pillow. Ensure manifest paths match `dist/`.
- [ ] **Step 2: `npm run build`** → PASS; `dist/manifest.webmanifest` contains icons and standalone; service worker exists; dist includes index.html.
- [ ] **Step 3: Start preview server** (`npm run preview -- --port 4173` in background) and verify with Playwright at 390×844:
   * welcome → start → fill 4 answers → see recommended plan → choose plan and 3 weekdays → land in calendar with hero `今日计划`.
   * press `开始今日训练`/按计划记录 → editor prefilled with 4–6 exercises; edit one weight/reps; save → calendar today has body part marks; hero shows done.
   * add a body-part-only workout on yesterday → appears; edit → delete maybe.
   * change to stats → numbers are nonzero and correct; plan page shows `已练 1 / 3`.
   * reload → data persists; export yields a JSON download; modify state import flow maybe; invalid import shows error without clearing.
   * mobile viewport: no horizontal overflow (`document.documentElement.scrollWidth <= innerWidth`).
   * no console errors during flow.
   * after service worker ready, set offline and reload → page still loads; go offline from installed-like context.
   * capture screenshots to `screenshots/` for the final answer if useful.
- [ ] **Step 4: Fix issues, rerun tests/build/e2e.**
- [ ] **Step 5: Write README with install instructions** (npm install, npm run dev, npm run build, npm run preview; Android: open HTTPS URL in Chrome → ⋮ → 安装应用/添加到主屏幕; optional LAN caveat; data in localStorage; export/import; uninstall doesn't backup).
- [ ] **Step 6: Commit** `feat: pwa icons, e2e verification and docs`; leave final working tree clean; provide phone URL or exact next step.

---

## Execution Handoff (for reference)

- User approved the design and said `设计确认开始开发`; use **native inline execution** in this session (fastest, single implementer), not a subagent per task.
- TDD order per task: write failing test → run and see fail → implement → run and see pass → `npm run build` → commit.
- After all tasks: verify summary against spec, do a fresh whole-flow review (desktop+390px viewport), fix blocking issues, then deliver the phone install URL/steps.
- Spec is the binding authority. If a detail here conflicts with the spec, the spec wins; record a ruling in the ledger/final notes.
