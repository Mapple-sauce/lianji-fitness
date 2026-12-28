# 验收记录

- 日期：2026-12-28
- 验收设备：Android 为主要目标；浏览器用 Chromium（390×844 手机视口、DPR 2、zh-CN、Asia/Shanghai、触屏）验证
- 设计文档：[2026-12-25-fitness-app-design.md](superpowers/specs/2026-12-25-fitness-app-design.md)

## 自动化检查

| 检查 | 结果 | 证据 |
|---|---|---|
| 单元测试 `npm test` | 15 个测试文件、114 项通过 | 日期、统计、建议、存储校验、计划、推荐、训练草稿、自定义计划、进展计算、动作改名、扩充动作库、组间休息设置、动作图解 |
| TypeScript + 生产构建 `npm run build` | 通过 | `dist/` 含 `index.html`、JS/CSS、字体、`manifest.webmanifest`、`sw.js`、3 个 PNG 图标 |
| `scripts/e2e_flow.py` | PASS | [e2e-report.json](../screenshots/e2e-report.json) |
| `scripts/e2e_secondary.py` | PASS | [secondary-report.json](../screenshots/secondary-report.json) |
| `scripts/e2e_pwa.py`（生产预览） | PASS | 支持 offline reload；见下方说明和报告 |
| `scripts/e2e_corrupt.py` | PASS | 损坏数据不静默覆盖，原文可下载，清空后回到引导 |
| `scripts/e2e_v2.py` | PASS | 动作纪录/1RM 走势弹窗、自定义计划创建/启用/编辑/删除、带入训练、休息计时器 |
| `scripts/e2e_v3.py` | PASS | 两套三分化计划、复制并编辑内置计划、月度日程、动作改名和改组数保存 |
| `scripts/e2e_v4.py` | PASS | 月历优先布局、点日期→选胸→自动筛选胸部动作→坐姿推胸 30kg×4 组、桌面双栏月历 |
| `scripts/e2e_v5.py` | PASS | 「我的」组间休息设置：±15 秒、快捷值、立即保存；训练页按 120 秒倒计时；+30/结束；刷新保留 |
| `scripts/e2e_v6.py` | PASS | 动作图解弹窗：2 张本地图片加载、动作步骤、呼吸节奏、常见错误、wger 来源与 CC 许可链接；单图模式；搜索「肩外扩」添加绳索肩外旋 |

## v6 追加验证（2026-12-28）

- **图解数据**：59 个常用动作、89 张图，全部从 wger.de 的 CC BY-SA 3.0 / 4.0 图片下载，等比缩小并转为 WebP（共约 2.9 MB）；原始来源、作者、许可完整记录于 [CREDITS.md](../public/exercise-guides/CREDITS.md)
- **肩外扩/肩外旋**：新增 `shoulder-external-rotation`「绳索肩外旋」（肩部/器械），搜索别名 `肩外扩`、`肩外旋`、`外旋`；同时给哑铃侧平举加 `肩外展` 别名。wger 来源作者 gustavo5，CC BY-SA 4.0
- **入口**：训练编辑页的每个有图解的动作旁新增「动作图解」按钮，点击打开弹窗（不改动已有训练草稿）
- **弹窗内容**：动作示意图（1–2 张）、一句话要点、3 步动作步骤、呼吸节奏、常见错误、注意事项、wger/作者/CC 许可来源与 Mayo Clinic/ACE Fitness 参考
- **E2E**：杠铃卧推显示 2 张图片、3 步、呼吸、错误与 4 个来源链接，本地 WebP 请求成功且 `naturalWidth > 0`；坐姿推胸单图模式可见；关闭可回到编辑页
- **离线**：`e2e_pwa.py` 增加未联网状态下 `fetch('exercise-guides/barbell-bench-press-1.webp')` 断言，200 + image/webp + 有内容；构建 precache 从 39 项增至 127 项（3776.60 KiB）
- **回归**：`npm test` 114 项 / 15 文件通过；`npm run build`；全部 8 个旧流程 + `e2e_v6.py` 重跑；线上 GitHub Pages 更新后再次通过线上 PWA 检查
- **截图**：[90-v6-exercise-guide](../screenshots/90-v6-exercise-guide.png)、[91-v6-exercise-guide-source](../screenshots/91-v6-exercise-guide-source.png)

## GitHub Pages 部署验证（2026-12-27）

- 授权并部署的 GitHub 账号：`Mapple-sauce`
- 公开仓库：<https://github.com/Mapple-sauce/lianji-fitness>
- 线上 HTTPS 地址：<https://mapple-sauce.github.io/lianji-fitness/>
- Actions 工作流 `Deploy 练记 to GitHub Pages` 运行成功：build → configure-pages → upload-pages-artifact → deploy-pages 全部 success
- 线上地址、`manifest.webmanifest`、`registerSW.js`、`sw.js` 均返回 HTTP 200
- 用线上地址重跑 `scripts/e2e_pwa.py`：通过；Service Worker 控制、manifest 3 个图标、断网重新加载、离线切换统计均正常
- 部署 base path：`/lianji-fitness/`；本地仍使用 `/`；由 `LIANJI_BASE` 环境变量控制
- 2026-12-28 图标更新：橙色圆章外围由深绿色改为纯白，重新生成 `icon-*-white.png`（192/512/maskable）和 `favicon-white.svg`；manifest 与 HTML 引用改为新文件名以绕过旧图缓存。Pillow 检查四角与上边中点像素均为 `(255,255,255,255)`；`e2e_pwa.py` 重新通过（每个图标尺寸/用途断言正常、离线无 console error）。本次只改静态图标，不读写训练数据的 `localStorage` 结构

## v5 追加验证（2026-12-27）

- **设置入口**：「我的」页新增「组间休息」卡片，显示当前默认秒数（旧数据缺省时显示 90 秒）
- **调整**：点 +15 秒：90 → 105，立即写入 state；点 −15 秒：105 → 90；点快捷 120 秒：120，`aria-pressed=true`；保存后 state.restSeconds=120
- **倒计时联动**：进入今天的训练编辑页，底部显示「开始 120 秒」按钮 → 点击后倒计时约 2:00 → 点 +30 秒后剩余约 2:30 → 点结束回到重新开始按钮
- **持久化**：刷新页面后 state.restSeconds 仍为 120，「我的」页仍显示 120；旧备份无该字段时可用，默认 90
- **校验**：新增单测覆盖 15–600 秒整数范围、非法值拒绝、±15 秒边界限制、旧状态缺省默认；存储校验允许缺省并拒绝 5、601、90.5
- **回归**：`npm test` 110 项 / 14 文件通过；`npm run build`；`e2e_flow.py`、`e2e_secondary.py`、`e2e_v2.py`（已更新为默认 90 秒）、`e2e_v3.py`、`e2e_v4.py`、`e2e_v5.py`、`e2e_corrupt.py`、`e2e_pwa.py` 全部 PASS
- **截图**：[80-v5-rest-setting-default](../screenshots/80-v5-rest-setting-default.png)、[81-v5-rest-setting-120](../screenshots/81-v5-rest-setting-120.png)、[82-v5-rest-timer-120](../screenshots/82-v5-rest-timer-120.png)

## v4 追加验证（2026-12-26）

- **月历优先**：日历页 DOM 顺序改为 页头 → 月历 → 选中日详情 → 今日建议 → 本月日程；390×844 手机首屏即可看到完整 42 格月历，卡片底部在首屏内（<844px）
- **宽屏**：1440×1000 视口下，日历页 `app-shell` 宽度 ≥1000px，月历在左、选中日详情在右（左右不重叠），本月日程在右列下方；无横向溢出
- **点日期记录**：选当前月 10 日 → 记录这次训练 → 部位 chips 含 胸 / 肩 / 腿 / 腹（核心的显示名改为「腹」）
- **按部位筛选**：选「胸」→ 出现提示「已选「胸」…」→ 添加动作弹窗自动选中「胸」筛选，列表显示坐姿推胸、杠铃卧推等胸部动作，不显示杠铃深蹲
- **30kg × 4 组**：搜索「推胸」→ 添加「坐姿推胸」→ 默认 3 组，点添加一组 → 4 组均填 30kg × 10 次 → 保存
  - localStorage 确认：日期正确、`bodyParts: ['chest']`、`exerciseId: 'machine-chest-press'`、4 个 `{weightKg:30,reps:10}`
  - 选中日详情显示「胸」「坐姿推胸」「30kg × 10…」；本月日程也显示该记录
- **动作库**：从 56 增至 68 个；胸、肩、腿、腹各至少有 9 个动作。新增动作 ID/名称/所属部位有单测覆盖
- **回归**：`npm test` 105 项 / 12 文件通过；`npm run build`；全部 7 个 E2E（flow/secondary/v2/v3/v4/corrupt/pwa）重跑 PASS
- **截图**：[70-v4-month-first-mobile](../screenshots/70-v4-month-first-mobile.png)、[71-v4-chest-exercise-filter](../screenshots/71-v4-chest-exercise-filter.png)、[72-v4-desktop-month-workspace](../screenshots/72-v4-desktop-month-workspace.png)

## v3 追加验证（2026-12-26）

- **三分化计划**：内置计划从 5 套增至 6 套，新增「三分化 · 胸背 / 肩臂 / 腿」；原「推拉腿」更名为「三分化 · 推/拉/腿」
  - 新计划 3 天：胸背日（胸/背 6 个动作）、肩臂日（肩/臂 6 个动作）、腿日（腿/臀/核心 6 个动作），每天 4 组主项 + 3 组辅助
- **复制并编辑**：打开内置「三分化 · 胸背 / 肩臂 / 腿」→ 点「复制并编辑这份计划」→ 复制的计划有独立 id，不覆盖内置模板
  - 改计划名为「我的三分化」→ 训练日 1 改名「胸背日·强化」→ 移除「直臂下压」→ 添加「引体向上」→ 杠铃卧推改 5 组、次数上限 8 → 保存
  - 检查保存后的自定义计划：动作、组数、次数和部位重点（胸/背）均正确
- **启用与日历**：默认选周一/三/五 → 改选包含今天 → 当前计划卡片显示「我的三分化」→ 今日建议为「今日计划」→ 日历选中日显示「腿日」及 6 个计划动作、目标组数次数、部位标签
- **月度日程**：点开「本月日程」→ 按当前月份列出所有有记录或计划安排的日期 → 每条显示日期、状态（计划/已记录）、计划名和训练日、部位标签、每个动作名及组数/次数
  - 截图：[61-v3-month-agenda](../screenshots/61-v3-month-agenda.png)
- **动作改名**：打开计划带入的训练 → 第一个动作「杠铃深蹲」→ 点「改名」→ 输入「深蹲（主力）」→ 第一组填 60kg×5 → 添加一组（4→5 组）→ 保存
  - 日历当天卡片、本月日程都显示「深蹲（主力）」和新的组数/重量；刷新后仍显示改名
  - localStorage 的 workout exercise 有 `displayName: '深蹲（主力）'`，`sets.length` 增加 1，identity 仍是 `barbell-squat`
  - 截图：[62-v3-renamed-exercise-editor](../screenshots/62-v3-renamed-exercise-editor.png)、[63-v3-recorded-agenda](../screenshots/63-v3-recorded-agenda.png)
- **回归**：`npm test` 全绿（103 项 / 12 文件）；`npm run build`；`e2e_flow.py`、`e2e_secondary.py`、`e2e_v2.py`、`e2e_v3.py`、`e2e_corrupt.py`、`e2e_pwa.py` 全部 PASS
- **新增单测**：复制计划生成新 id/训练日 id；displayName 的存储校验（可缺省、≤40 字、必须是字符串）；workout draft 复制保留 displayName

## v2 追加验证（2026-12-26）

- **动作纪录与进展**：注入 3 条历史卧推（40kg×10、42.5kg×8、45kg×6）→ 统计页出现动作纪录 → 打开「杠铃卧推」进展弹窗 → 显示最佳估算 1RM 54kg、最重一组 45kg、走势图 3 个点、每次训练 3 行
- **自定义计划**：计划页点「新建自定义计划」→ 名称/简介 → 改两个训练日名为「推日」「拉日」→ 搜索并添加杠铃卧推、哑铃肩推、杠铃划船 → 修改组数 4、次数上限 10 → 保存
  - 自动计算部位重点为「胸、肩」和「背」
  - 计划详情出现「编辑计划」「删除计划」「设为当前计划」
- **启用**：安排训练日对话框默认 2 天（Mon/Thu）→ 改成包含今天的 2 天 → 开始这个计划 → 当前计划卡片显示「我的推拉计划」→ 日历的今日建议显示「今日计划 · 我的推拉计划 · 拉日」→ 开始今日训练时正确带入「杠铃划船」
- **休息计时器**：训练编辑页底部出现 `60 秒 / 90 秒 / 120 秒` → 点 60 秒 → 倒计时 1:00 → 点 +30 秒仍运行 → 点结束回到预设按钮
- **编辑/删除自定义计划**：改名为「我的推拉计划 2.0」→ 保存后名称更新且 activePlan 保留（训练日 id 未变）→ 删除计划后 customPlans 为空、activePlan 清空、回到计划列表
- **回归**：重跑 `e2e_flow.py`、`e2e_secondary.py`、`e2e_corrupt.py`、`e2e_pwa.py` 全部 PASS；`tsc --noEmit` 与生产构建 PASS
- **存储校验新增测试**：自定义计划 id 冲突、重点与动作不一致、空动作日、错误组数/次数、activePlan 训练日数量不符均被拒绝；旧版无 `customPlans` 的状态可正常读取

v2 截图：[50-v2-progress-modal](../screenshots/50-v2-progress-modal.png)、[51-v2-custom-plan-editor](../screenshots/51-v2-custom-plan-editor.png)、[52-v2-custom-plan-detail](../screenshots/52-v2-custom-plan-detail.png)、[53-v2-custom-plan-calendar](../screenshots/53-v2-custom-plan-calendar.png)、[54-v2-rest-timer](../screenshots/54-v2-rest-timer.png)

## 已实际走过的流程（Chromium 手机视口）

### 主流程（e2e_flow.py）
1. 首次打开 → 欢迎页 → 开始设置 → 选增肌/健身房 → 看到推荐「新手全身入门」
2. 使用这个计划 → 选训练日 三/五/六 → 开始练
3. 日历首页：今日建议显示「今日计划 · 新手全身入门 · 全身 C」；月历今日格高亮，计划日有空心圈
4. 开始今日训练 → 计划带入 5 个动作、13 组 → 修改第一组重量为 40kg → 保存
5. 今日建议变为「今日已完成」；日历格出现 胸/背/臂 等部位标记；详情中正确显示 40kg × 10 等摘要
6. 选昨天 → 记录这次训练 → 只选「胸」 → 保存 → 昨日格显示「胸」，详情显示「只记录了部位」
7. 统计（本周）：训练次数 2、训练天数 2、总组数 13、总容量 400kg；部位组数 手臂 4、胸 3、背 3、腿 3
8. 本月切换正常
9. 计划页：当前计划卡片；本周已练 1 / 3；计划详情页完整显示 3 个训练日动作与组次
10. 我的页；导出备份 `fitness-backup-2026-12-26.json`（2 条 workouts）；导入无效 JSON 显示错误且状态不变；导入刚导出的备份成功
11. 刷新页面：不重复引导，数据仍在
12. 清空所有数据：确认后回到引导页

### 第二条路径（e2e_secondary.py）
- 跳过引导 → 日历空状态 → 计划页提示「先让我认识你」→ 去「我的」设个人情况（健身房/每周4天）
- 我的 → 保存个人情况 → 计划页推荐「上下肢分化」→ 打开安排训练日对话框（默认 4 天）→ 开始这个计划
- 当前计划卡片显示「上下肢分化」；取消当前计划 → 恢复推荐
- 从日历新建训练 → 添加动作 → 搜索「卧推」→ 添加「杠铃卧推」→ 自动选部位「胸」→ 修改第一组为 30kg → 保存
- 日历正确显示 `杠铃卧推`、`30kg × 10`、`自重 × 10`
- 「再记一次训练」→「复制上次」→ 动作和组/重量被复制 → 保存后同日两条记录
- 编辑 → 删除其中一条 → 记录数减为 1
- 点未来日期：只显示「这一天还没到」，没有「记录这次训练」/按计划按钮（只读）
- 刷新：保留跳过引导状态、个人情况、剩余记录

### 关键边界 / Review Focus
- **本地日期**：2026-12-25 的星期计算为周五；周首为周一；跨月、跨年、闰日、42 格日历有单元测试
- **损坏/导入数据**：非 JSON、错误 schema、错误 body part、负重量、0 次、无组、无部位和动作、未来日期、无效 activePlan 都由 `validateState` 拒绝；不覆盖原数据
- **部分输入**：只记部位的记录可以保存并进日历，但不计入部位组数；空白重量显示为自重；次数 0 被拒绝
- **计划边界**：`startedOn` 之前不计本周已练；更换计划重置为今天；可选 2～模板天数个训练日（周一优先排序映射）；非计划日显示休息日
- **PWA 离线**：首次在线加载后 Service Worker 控制页面；断网 reload 仍可打开，已加的记录仍在，断网切到统计页也正常
- **无横向溢出**：390×844 下走过 welcome / questions / recommend / days / calendar / editor / stats / plans / plan-detail / me 均检查 `scrollWidth ≤ innerWidth`
- **无 console/page error**：上述 E2E 均收集；最后为 0 条

## PWA 验证细节

- Manifest：`name`、`short_name`、`display: standalone`、`start_url: /`、`scope: /`、`theme_color`、`background_color` 正确
- 图标：`icon-192.png` (192×192)、`icon-512.png` (512×512)、`icon-maskable-512.png` (512×512, purpose maskable)；与声明尺寸一致
- `Page.getAppManifest` errors：`[]`
- Headless Chromium 的 `Page.getInstallabilityErrors` 仅返回 `in-incognito`（因为 Playwright 使用无痕上下文；不是 manifest 错误）
- Service Worker：`navigator.serviceWorker.controller` 存在；离线 reload 成功
- 请求来源：本地验证仅 `http://127.0.0.1:4173`，无第三方分析/广告/远程字体请求
- 通过临时 HTTPS 隧道访问时 Nginx/Vite 允许 pinggy 域名（`vite.config.ts` 的 `allowedHosts`）。Pinggy 免费隧道会先显示一次访客提醒页，点 `Enter site` 后进入练记。
- 临时隧道有失效时间（Pinggy 免费约 60 分钟）；长期使用请把 `dist/` 部署到固定 HTTPS 静态托管。

## 截图

- 欢迎页：[01-onboarding-welcome.png](../screenshots/01-onboarding-welcome.png)
- 问卷：[02-onboarding-questions.png](../screenshots/02-onboarding-questions.png)
- 推荐页：[03-onboarding-recommend.png](../screenshots/03-onboarding-recommend.png)
- 选择训练日：[04-onboarding-days.png](../screenshots/04-onboarding-days.png)
- 日历（今日计划）：[05-calendar-today-plan.png](../screenshots/05-calendar-today-plan.png)
- 训练编辑：[06-workout-editor.png](../screenshots/06-workout-editor.png)
- 保存后的日历：[08-calendar-today-saved.png](../screenshots/08-calendar-today-saved.png)
- 仅记录部位的过去日期：[10-calendar-past-bodypart.png](../screenshots/10-calendar-past-bodypart.png)
- 统计：[11-stats-week.png](../screenshots/11-stats-week.png)
- 计划页：[13-plans.png](../screenshots/13-plans.png)
- 计划详情：[14-plan-detail.png](../screenshots/14-plan-detail.png)
- 我的：[15-me.png](../screenshots/15-me.png)
- 安排训练日对话框：[32-weekday-dialog.png](../screenshots/32-weekday-dialog.png)
- 动作搜索：[34-exercise-picker-search.png](../screenshots/34-exercise-picker-search.png)
- 添加动作后的编辑页：[35-editor-added-exercise.png](../screenshots/35-editor-added-exercise.png)
- 断网后的日历：[20-pwa-offline-calendar.png](../screenshots/20-pwa-offline-calendar.png)

（部分截图用 full_page，固定定位的底部导航/临时 toast 在长图里会出现在截图中间，这是截图方式导致；单屏实际显示正常。）

## 未做的手工验证

- 没有在真实的 Android 手机上点过一次「安装应用」；只验证了 manifest / 图标 / service worker / offline 与 Chromium 的安装检查（除 incognito 提示外无错误）。
- 没有实际试过数据量很大时的表现、浏览器清理存储/卸载后恢复（文档已说明需先导出备份）。
