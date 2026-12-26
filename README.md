# 练记 · 健身记录 PWA

把每一次训练，记成看得见的进步。

一个中文、无广告、无订阅、无账号的个人健身记录 App。用日历记录每天练过的部位，按计划训练，得到简单的计划建议，并查看肌群统计。数据只保存在手机本地。

> 设计和范围见 [设计文档](docs/superpowers/specs/2026-12-25-fitness-app-design.md)；竞品与需求在 [competitor-analysis.md](competitor-analysis.md)、[request.md](request.md)。

## 第一版有什么

- **日历**：月历显示训练日与当天部位（`胸/背/肩/臂/腿/臀/核/氧/全`）；点任意过去/今天的日期查看、补记、编辑、删除；同一天可多条记录
- **训练记录**：9 个部位可多选；动作、组数、次数、重量；时长、备注；自动带入上次成绩；`复制上次`
- **动作库**：约 50 个常见动作，支持搜索和按部位筛选；不需要自建动作
- **5 套预设计划**：新手全身入门、上下肢分化、推拉腿、居家哑铃、自重入门；选择训练日、设为当前计划、查看今日/下次训练
- **简单建议**：根据目标、经验、器械、每周天数推荐计划；没有当前计划时按上次部位间隔给建议；达到计划次数上限时给加量提示
- **统计**：本周/本月训练次数、训练天数、总组数、总容量、各部位组数
- **本地数据**：无登录；导出/导入 JSON 备份；可清空
- **PWA**：可安装到 Android 主屏幕，断网可用；应用图标、离线缓存
- **其他**：可跳过引导、随时修改个人情况、无广告、无付费墙

### 第一版明确不做

自定义计划/动作、动作替换、休息计时器、RPE/热身/超级组、PR/1RM 曲线、提醒、深色模式、云同步、账号、社交、课程、饮食/睡眠、AI 教练、手表、iOS 原生、APK 包装。

## 在 Android 手机上安装

1. 用 **Android Chrome** 打开交付时给出的 **HTTPS 地址**（需要联网一次）。
   如果先看到一个 Pinggy 的免费隧道提醒页，点一次 **Enter site** 就能进入练记。
2. 点浏览器右上角 **⋮** → **「安装应用」** 或 **「添加到主屏幕」** → 确认。
3. 回到桌面点「练记」图标：全屏打开、断网也能用。
4. 首次加载会缓存全部资源。安装后数据存在手机的浏览器本地；**清理浏览器站点数据/卸载会丢失数据**，请先用「我的 → 导出备份」。

> PWA 的安装和离线能力需要 HTTPS（或 localhost）。用普通局域网 HTTP 地址只能浏览，不能安装。聊天里给的是临时 HTTPS 地址；长期使用建议部署到任一 HTTPS 静态托管（把 `dist/` 整个目录上传即可，无需服务端）。本地服务器地址只在运行期间有效。

## 本地运行

要求：Node.js 20+（本机使用 Node 24）、npm。

```powershell
npm install
npm run dev        # http://127.0.0.1:5173 开发预览
npm run build      # tsc --noEmit && vite build，输出 dist/
npm run preview    # 生产构建预览，默认 http://127.0.0.1:4173
npm test           # vitest：79 个纯逻辑单元测试
```

`dist/` 是纯静态文件：`index.html`、JS/CSS、字体、`manifest.webmanifest`、`sw.js`、图标。任何 HTTPS 静态托管都可以直接用。

## 测试与验证

- `npm test`：日期/统计/建议/存储校验/训练草稿等 79 个单元测试（7 个测试文件）
- 浏览器端验证脚本（需要 Python + Playwright + Chromium，需要先启动 dev / preview 服务）：
  - `scripts/e2e_flow.py` — 手机视口完整流程：欢迎 → 问卷 → 推荐 → 选训练日 → 计划 → 训练记录 → 仅部位记录 → 统计 → 计划进度 → 计划详情 → 我的 → 导出/错误导入/有效导入 → 刷新 → 清空
  - `scripts/e2e_secondary.py` — 跳过引导、个人情况驱动推荐、计划对话框/取消、动作搜索添加、复制上次、删除、未来日期只读、刷新
  - `scripts/e2e_pwa.py` — 生产构建 manifest/图标、Service Worker 控制、断网后重新加载、离线读取数据、离线切换统计
  - `scripts/e2e_corrupt.py` — 损坏的 localStorage 不静默覆盖；下载原文、清空恢复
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
  components/  screens/  styles.css
  App.tsx  main.tsx
public/
  icons/icon-192.png  icon-512.png  icon-maskable-512.png  favicon.svg
scripts/
  generate_icons.py  e2e_flow.py  e2e_secondary.py  e2e_pwa.py  e2e_corrupt.py
```

## 数据说明

- 存储：浏览器 `localStorage`，key `fitness-record:v1`，整个状态是一个带 `schemaVersion: 1` 的 JSON 对象。
- 数据只保存在当前这台设备的浏览器里；没有网络请求或第三方统计。
- 日期一律按本地日历日处理（`YYYY-MM-DD`），不会因 UTC 偏移差一天。
- 导出的备份文件名：`fitness-backup-YYYY-MM-DD.json`。
- 未来日期不能记录，只能查看（有计划的日期可以看到计划预览）。
- 位置/动作/计划均为本地种子数据，不含远程图片/视频/字体 CDN；字体由 npm 包本地打包。
- 字体：Barlow Condensed、IBM Plex Mono（SIL OFL）；中文标题使用系统衬线字体回退（Songti/SimSun/Noto Serif CJK 等）。图标为本项目用 Pillow 生成。

## 已知限制（第一版）

- 计划推荐是简单规则表，不是医疗或专业训练建议。
- 只记部位、不记动作明细的记录不会计入各部位组数（会进入训练次数/天数）。
- 编辑已有记录时不能把日期改到未来；更改日期会清掉 `planDayId`（不再算作来自某个计划日）。
- 更换当前计划会把 `startedOn` 重置为当天；之前（含本周早些时候）的记录不计入新计划的本周完成度。
- 临时 HTTPS 隧道每次重启地址都会变；正式长期使用请把 `dist/` 部署到固定 HTTPS 托管。
- 仅对 Android Chrome 验收过；其他浏览器未逐一验证。
