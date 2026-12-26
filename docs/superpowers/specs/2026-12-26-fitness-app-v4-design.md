# 练记 v4 追加设计（月历优先 / 点日期选部位选动作 / 动作库扩充）

- 日期：2026-12-26
- 用户诉求：界面优化，不要只显示周；要显示月历；点日期可以记录当天内容；先选部位（如胸、腿、肩、腹），再选该部位动作，例如「推胸，30kg × 4 组」；动作从网上常见训练动作中搜集
- 原则：数据仅本地保存；无第三方请求；不提升 `schemaVersion`

## 1. 月历优先与宽屏

- 原日历页顺序：页头 → 今日建议（大卡片）→ 月历 → 选中日详情 → 本月日程。月历并非周视图，但大卡片挡住了首屏，用户容易觉得「只看到周」或被今日内容淹没。
- v4 顺序：页头 → **月历** → 选中日详情 → 今日建议 → 本月日程。月历始终是整月 6 行 × 7 列（42 格），不是周视图。
- 月历卡片顶部增加明确标签「MONTH VIEW / 月历」与提示「点日期，记录当天」。
- 390×844 的首屏：月历整张卡片可见（底部小于 844px），可直接点任意当月日期。
- 宽屏（≥1000px）：仅日历页 `app-shell` 放宽到 1120px，CSS Grid 双栏：
  - 第一行（页头）跨两列
  - 第二行：左月历 / 右选中日详情
  - 第三行：左今日建议 / 右本月日程
- 仍使用原移动端样式在 <1000px 视口；其他页面仍保持 480px 手机列宽。

## 2. 点日期 → 选部位 → 选动作

- 点击月历任意过去/今天日期 → 选中日详情 → 「记录这次训练」进入编辑页
- 部位顺序沿用：胸、背、肩、手臂、腿、臀、腹、有氧、全身；原「核心」显示名改为「腹」（内部 id 仍为 `core`，旧数据兼容）
- 当只选一个部位时：
  - 部位 chips 下方提示「已选「胸」：点『添加动作』会先显示这个部位的动作」
  - 打开 `ExercisePicker` 时初始筛选自动设为该部位（仍可点「全部」或手动切换）
  - 例：选胸 → 打开选择动作 → 默认只显示胸部动作，列表包含「坐姿推胸」「杠铃卧推」「哑铃飞鸟」等
- 选胸后搜索「推胸」可直接找到「坐姿推胸」；加入后默认 3 组 × 10 次，点「添加一组」可到 4 组，再填重量 30kg 与次数
- 动作选择器仍是 v1 的搜索 + 部位筛选；增加自定义动作仍不在本次范围

## 3. 动作库扩充（网搜常见动作）

在原有 56 个动作上增加 12 个，共 68 个。每个动作仍只归属于一个主要部位，供部位统计不重复计算。

- 胸：`machine-chest-press` 坐姿推胸（器械）、`dumbbell-fly` 哑铃飞鸟
- 肩：`dumbbell-front-raise` 哑铃前平举、`cable-lateral-raise` 绳索侧平举、`reverse-pec-deck` 反向蝴蝶机
- 腿：`hack-squat` 哈克深蹲、`seated-leg-curl` 坐姿腿弯举
- 腹：`plank` 平板支撑、`side-plank` 侧平板支撑、`lying-leg-raise` 仰卧举腿、`reverse-crunch` 反向卷腹、`ab-wheel` 健腹轮

动作挑选参考了常见训练清单：

- 上海嘉定体育《如何正确使用健身房器械？》中「坐姿推胸器：锻炼胸大肌；调整座椅让把手对向胸中束，肩胛下沉，向前推再慢慢回放」。
  <http://mp.weixin.qq.com/s?__biz=MzI5NjAwNDQ5MQ==&mid=2651610245&idx=2&sn=8589e00396e81af0a68b3655f0873516>
- BOXROX：shoulders（overhead press、lateral raise 等）、legs（squat、leg press、RDL 等）、abs（hanging leg raise、reverse crunch、dead bug 等）相关动作清单。
  <https://www.boxrox.com/what-is-the-best-exercise-for-muscular-shoulders/>、
  <https://www.boxrox.com/leg-exercises-bodybuilding/>、
  <https://www.boxrox.com/12-best-bodyweight-moves-for-killer-abs/>、
  <https://www.boxrox.com/what-is-the-best-exercise-for-a-great-six-pack/>
- 动作名称、文字说明和训练建议是产品自己的中文改写，仅作通用健身参考，不替代专业教练或医生。

## 4. 验收

- `scripts/e2e_v4.py`：检查月历在今日建议前且首屏完整可见；点击日期 → 选胸 → 打开动作选择器已筛选胸 → 搜索推胸 → 添加坐姿推胸 → 4 组 30kg × 10 → 保存；选中日详情和月日程都显示；切到 1440×1000 验证双栏
- 新增单测：新动作的 id/名称/主要部位；胸/肩/腿/腹各至少 9 个动作
- 原有所有 E2E / 单测 / 构建 / PWA 离线检查重跑
- 截图：`70-v4-month-first-mobile.png`、`71-v4-chest-exercise-filter.png`、`72-v4-desktop-month-workspace.png`
