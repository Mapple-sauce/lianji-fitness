# 练记 · 健身记录 PWA

把每一次训练，记成看得见的进步。

一个中文、无广告、无订阅、无账号的个人健身记录 App。用日历记录每天练过的部位，按计划训练，得到简单的计划建议，并查看肌群统计。数据只保存在手机本地。

> 设计和范围见 [设计文档](docs/superpowers/specs/2026-12-25-fitness-app-design.md)；竞品与需求在 [competitor-analysis.md](competitor-analysis.md)、[request.md](request.md)。

## 当前功能（v6）

- **月历为主（v4）**：打开日历页先看到完整月历（不是周视图），6 行 × 7 列显示整月；点任意过去/今天的日期查看、补记、编辑、删除；同一天可多条记录
- **日历标记**：月历显示训练日与当天部位（`胸/背/肩/臂/腿/臀/腹/氧/全`），空心圈是计划训练日；电脑宽屏下左侧月历、右侧选中日详情
- **训练记录**：9 个部位可多选；动作、组数、次数、重量；时长、备注；自动带入上次成绩；`复制上次`
- **动作库（v4 扩充）**：69 个常见动作，支持搜索和按部位筛选；新增坐姿推胸、哑铃飞鸟、哑铃前平举、绳索侧平举、反向蝴蝶机、哈克深蹲、坐姿腿弯举、平板支撑、侧平板支撑、仰卧举腿、反向卷腹、健腹轮、绳索肩外旋。搜索「肩外扩」也能找到绳索肩外旋，「肩外展」别名指向哑铃侧平举
- **按部位选动作（v4）**：训练里只选了一个部位（例如「胸」）时，打开「添加动作」会自动筛选该部位的动作（如坐姿推胸），也可再切回「全部」
- **6 套预设计划**：新手全身入门、上下肢分化、**三分化 · 推/拉/腿**、**三分化 · 胸背 / 肩臂 / 腿**、居家哑铃、自重入门；选择训练日、设为当前计划、查看今日/下次训练
- **自定义计划（v2）**：新建/编辑/删除自己的计划；2–6 个训练日，每天选动作、设组数和次数范围；会自动计算部位重点，也可设为当前计划并带入训练
- **简单建议**：根据目标、经验、器械、每周天数推荐计划；没有当前计划时按上次部位间隔给建议；达到计划次数上限时给加量提示
- **统计**：本周/本月训练次数、训练天数、总组数、总容量、各部位组数
- **动作纪录与进展（v2）**：每个动作的训练次数、最佳估算 1RM、最重一组、每次训练历史；点开看 1RM 估算走势图
- **可设置的组间休息（v5）**：在「我的 → 组间休息」设置默认秒数（15–600 秒，±15 秒步进，快捷 60/90/120/180，默认 90 秒）；训练编辑页底部的「开始 N 秒」按这个设置倒计时，仍可临时 +30 秒、提前结束，结束时响铃/振动提示
- **月度日程（v3）**：日历页底部「本月日程」展开后，按日期列出这个月的计划和已记录训练，包含部位、动作名称、目标组数/次数或实际成绩；点日期回到当天详情
- **计划可编辑（v3）**：内置计划详情新增「复制并编辑这份计划」；复制出的自定义计划可改计划名、训练日名、动作、组数和次数范围，再设为当前计划
- **动作改名（v3）**：训练编辑页每个动作旁「改名」可改这次训练显示的动作名字（≤40 字）；改名只影响该次记录的展示，不影响动作历史、统计和 1RM 计算
- **动作图解（v6）**：训练编辑页点动作旁的「动作图解」可查看 59 个常用动作的示意图（89 张，来自 wger.de 开放动作库，CC BY-SA 3.0 / 4.0）；同时显示动作步骤、呼吸节奏、常见错误、注意事项和图片许可来源，图片已打包离线缓存
- **本地数据**：无登录；导出/导入 JSON 备份；可清空
- **PWA**：可安装到 Android 主屏幕，断网可用；应用图标、离线缓存
- **图标**：橙色「练」字圆章，外围白色背景；图标文件名带 `-white` 后缀，更新安装后会自动拉取新版图标
- **其他**：可跳过引导、随时修改个人情况、无广告、无付费墙

### 还没做的功能

自定义动作、动作替换、RPE/热身/超级组、体重/围度、提醒、深色模式、云同步、账号、社交、课程、饮食/睡眠、AI 教练、手表、iOS 原生、APK 包装。

## 在 Android 手机上安装

1. 用 **Android Chrome** 打开固定 HTTPS 地址：**<https://mapple-sauce.github.io/lianji-fitness/>**（首次需要联网一次）。这是 GitHub Pages，不需要家里的电脑开着。
2. 点浏览器右上角 **⋮** → **「安装应用」** 或 **「添加到主屏幕」** → 确认。
3. 回到桌面点「练记」图标：全屏打开、断网也能用。
4. 首次加载会缓存全部资源。安装后数据存在手机的浏览器本地；**清理浏览器站点数据/卸载会丢失数据**，请先用「我的 → 导出备份」。

> PWA 的安装和离线能力需要 HTTPS（或 localhost）。用普通局域网 HTTP 地址只能浏览，不能安装。当前固定 HTTPS 地址由 GitHub Pages 提供；临时隧道地址会过期，不能作为长期入口。

### GitHub Pages 部署

- 线上地址：<https://mapple-sauce.github.io/lianji-fitness/>
- 源码仓库：<https://github.com/Mapple-sauce/lianji-fitness>
- 触发方式：推送到 `main`（或手动运行 Actions 里的 `Deploy 练记 to GitHub Pages`）
- 工作流：`.github/workflows/deploy-pages.yml` → `npm ci` → 用 `LIANJI_BASE=/<仓库名>/` 构建 → 上传 `dist/` → 部署 Pages
- 仓库为公开仓库；源码不含任何真实用户训练数据（数据只在每台手机的浏览器 localStorage 里）

### 蜂窝数据 / 长期使用

出门在健身房用蜂窝数据时，手机需要一个**公网可达的 HTTPS 地址**；`127.0.0.1` 和局域网 IP 都只在家里有效。最省事的长期方案是把 `dist/` 部署到任意 HTTPS 静态托管（不需要后端）：

- Cloudflare Pages / Netlify / Vercel / GitHub Pages 都可以；上传整个 `dist/` 目录即可
- 也可以直接上传项目根目录的 `lianji-pwa-dist.zip`（里面就是 `dist/` 的内容）
- 用 Android Chrome 打开这个固定 HTTPS 地址 → 安装应用 → 回到桌面打开；首次加载后 Service Worker 会缓存全部资源，之后在健身房断网也能记录

Pinggy / Cloudflare quick tunnel 这类临时 HTTPS 地址只适合马上装到手机测试：地址会变、依赖家里的电脑开机；**长期记录请使用固定域名的静态托管**，因为浏览器本地数据按域名分开保存，换域名不会自动带着旧数据走。换地址前记得「我的 → 导出备份」。

## 本地运行

要求：Node.js 20+（本机使用 Node 24）、npm。

```powershell
npm install
npm run dev        # 开发预览：http://127.0.0.1:5173，或手机访问 http://<电脑局域网 IP>:5173
npm run build      # tsc --noEmit && vite build，输出 dist/
npm run preview    # 生产构建预览：http://127.0.0.1:4173，或手机访问 http://<电脑局域网 IP>:4173
npm test           # vitest：114 个纯逻辑单元测试
```

`dist/` 是纯静态文件：`index.html`、JS/CSS、字体、`manifest.webmanifest`、`sw.js`、图标。任何 HTTPS 静态托管都可以直接用。

## 电脑端直接调试

不要在电脑上打开 Pinggy 临时地址——它只是给手机用的临时 HTTPS，过期或网络受限时会 `ERR_CONNECTION_CLOSED`。

直接用本机地址：

- **开发调试（热更新，推荐改代码时用）**：<http://127.0.0.1:5173>，或运行 `npm run dev` / `npm run dev:desktop`（自动开浏览器）
- **生产构建预览（测 PWA / 离线和真实构建）**：<http://127.0.0.1:4173>，或运行 `npm run preview` / `npm run preview:desktop`

Chrome 调试步骤：

1. 打开 <http://127.0.0.1:5173>（电脑本机，不依赖外网）
2. `F12` 打开 DevTools → `Ctrl+Shift+M` 切到手机设备栏 → 选 390×844 左右尺寸
3. `Console` 看运行错误；`Network` 切 Offline 测试断网；`Application → Service Workers` 看离线缓存（4173 预览）
4. 改完代码保存，5173 热更新会自动刷新；`npm test` 跑单元测试，`npm run build` 检查类型与生产构建

电脑自己用 `127.0.0.1`（或 `localhost`）；这个地址只代表当前电脑。手机 Debug 时才用下面的局域网地址或 HTTPS 隧道。

## 手机访问（同一 Wi-Fi）

**手机不能打开 `http://127.0.0.1:4173`**——在手机上，`127.0.0.1` 指的是手机自己，不是电脑。应该用电脑的局域网 IP：

- 当前电脑局域网 IP：`192.168.1.248`（路由器重启后可能变化；可用 `ipconfig` 或 `Get-NetIPAddress -AddressFamily IPv4` 查看）
- **手机生产预览：<http://192.168.1.248:4173>**
- 手机开发调试：<http://192.168.1.248:5173>

`npm run dev` / `npm run preview` 已改为监听 `0.0.0.0`，所以同一 Wi-Fi 下的手机可以访问。若手机仍打不开：确认手机和电脑在同一 Wi-Fi/路由器；Windows 防火墙允许 Node.js（本机已有 Node.js 入站规则）；路由器没有开启「AP 隔离 / 访客网络隔离」；手机浏览器用 Android Chrome 直接打开 IP 地址。

注意：这是 HTTP 局域网地址，可以浏览和记录训练，但 **PWA 安装和 Service Worker 离线需要 HTTPS**；需要在手机安装（添加到主屏幕）时，请用 HTTPS 隧道或把 `dist/` 部署到静态托管。手机通过这个地址写入的数据存在手机自己的浏览器里，不会自动与电脑同步；要迁移请用「我的 → 导出备份 / 导入备份」。

## 测试与验证

- `npm test`：日期/统计/建议/存储校验/训练草稿/自定义计划/进展计算/动作改名/新增动作库/休息设置/动作图解数据等 114 个单元测试（15 个测试文件）
- 浏览器端验证脚本（需要 Python + Playwright + Chromium，需要先启动 dev / preview 服务）：
  - `scripts/e2e_flow.py` — 手机视口完整流程：欢迎 → 问卷 → 推荐 → 选训练日 → 计划 → 训练记录 → 仅部位记录 → 统计 → 计划进度 → 计划详情 → 我的 → 导出/错误导入/有效导入 → 刷新 → 清空
  - `scripts/e2e_secondary.py` — 跳过引导、个人情况驱动推荐、计划对话框/取消、动作搜索添加、复制上次、删除、未来日期只读、刷新
  - `scripts/e2e_pwa.py` — 生产构建 manifest/图标、Service Worker 控制、断网后重新加载、离线读取数据、离线切换统计
  - `scripts/e2e_corrupt.py` — 损坏的 localStorage 不静默覆盖；下载原文、清空恢复
  - `scripts/e2e_v2.py` — 动作纪录/1RM 走势弹窗、自定义计划创建/启用/编辑/删除、自定义计划带入训练、休息计时器
  - `scripts/e2e_v3.py` — 两套三分化计划、复制并编辑内置计划、月度日程、改名/改组数后保存、刷新持久化
  - `scripts/e2e_v4.py` — 月历优先布局与首屏完整月历、点日期→选胸→筛选动作→坐姿推胸 30kg×4 组保存、桌面宽屏双栏月历
  - `scripts/e2e_v5.py` — 「我的」设置组间休息（±15、快捷值、立即保存）、训练页按 120 秒倒计时、+30、结束、刷新后设置保留
  - `scripts/e2e_v6.py` — 打开动作图解弹窗：2 张本地图片、动作步骤、呼吸、常见错误、CC 许可与 wger 来源；单图模式；搜索「肩外扩」添加绳索肩外旋
  - 测试产物：`screenshots/*.png`、`screenshots/*-report.json`、`artifacts/`
- 手工检查过 390×844 手机视口无横向滚动；360px 宽也做了 CSS 调整。完整检查见 [验收记录](docs/verification.md)。

## 目录结构

```
docs/
  superpowers/specs/2026-12-25-fitness-app-design.md  # 设计文档
  superpowers/plans/2026-12-26-fitness-app.md          # 实现计划
src/
  types.ts
  data/bodyParts.ts  data/exercises.ts  data/plans.ts  data/options.ts
  lib/date.ts  lib/stats.ts  lib/suggestions.ts  lib/recommend.ts
  lib/storage.ts  lib/workoutDraft.ts  lib/download.ts
  lib/customPlan.ts  lib/planCatalog.ts  lib/progress.ts
  components/  screens/  styles.css
  App.tsx  main.tsx
public/
  icons/icon-192-white.png  icon-512-white.png  icon-maskable-512-white.png  favicon-white.svg
scripts/
  generate_icons.py  e2e_flow.py  e2e_secondary.py  e2e_pwa.py  e2e_corrupt.py  e2e_v2.py  e2e_v3.py  e2e_v4.py  e2e_v5.py  e2e_v6.py
```

## 数据说明

- 存储：浏览器 `localStorage`，key `fitness-record:v1`，整个状态是一个带 `schemaVersion: 1` 的 JSON 对象。
- v2 在状态中新增可选字段 `customPlans`（旧备份没有该字段也能导入）；未改 schemaVersion，导出备份会包含自定义计划。
- v3 在训练动作上新增可选 `displayName`（动作改名）；旧备份没有该字段仍可导入，不影响按 `exerciseId` 的统计和历史匹配。
- 数据只保存在当前这台设备的浏览器里；没有网络请求或第三方统计。
- 日期一律按本地日历日处理（`YYYY-MM-DD`），不会因 UTC 偏移差一天。
- 导出的备份文件名：`fitness-backup-YYYY-MM-DD.json`。
- 未来日期不能记录，只能查看（有计划的日期可以看到计划预览）。
- 位置/动作/计划均为本地种子数据，不含远程图片/视频/字体 CDN；字体由 npm 包本地打包。
- 字体：Barlow Condensed、IBM Plex Mono（SIL OFL）；中文标题使用系统衬线字体回退（Songti/SimSun/Noto Serif CJK 等）。图标为本项目用 Pillow 生成。

## 已知限制

- 计划推荐是简单规则表，不是医疗或专业训练建议。
- 只记部位、不记动作明细的记录不会计入各部位组数（会进入训练次数/天数）。
- 编辑已有记录时不能把日期改到未来；更改日期会清掉 `planDayId`（不再算作来自某个计划日）。
- 更换当前计划会把 `startedOn` 重置为当天；之前（含本周早些时候）的记录不计入新计划的本周完成度。
- 自定义计划可以建 2–6 个训练日；编辑使用中的自定义计划时，如果改动让原来的训练日安排不足 2 天，当前计划会被取消，需要重新选择训练日。
- 1RM 是 Epley 公式的估算值（重量 ×（1 + 次数 ÷ 30）），不是真实极限重量；自重动作没有 1RM 估算，只显示次数与历史。
- 自定义动作尚未支持；自定义计划里只能选择内置动作库的动作。
- 「改名」是本次训练记录中的显示名，不会改动作库、历史记录或 1RM 计算所用的动作；要长期使用新名字，目前只能给每次训练分别改名。
- 临时 HTTPS 隧道每次重启地址都会变；正式长期使用请把 `dist/` 部署到固定 HTTPS 托管。
- 仅对 Android Chrome 验收过；其他浏览器未逐一验证。
