# 练记 v6 追加设计（动作图解与动作细节）

- 日期：2026-12-28
- 用户诉求：对一些动作不了解细节和做法，希望网上搜索权威的动作图片作为指导，再配一点动作细节
- 原则：本地优先、离线可用；不盗用商业健身站图片；明确署名与许可；不提升 `schemaVersion`

## 1. 图片怎么选

- 从公开的开放式健身数据库 **[wger.de](https://wger.de/)** 查找动作插图/照片；通过 `https://wger.de/api/v2/exerciseimage/` 和 `exerciseinfo/` 核对动作名称与图片。
- 只选择明确标为 **CC BY-SA 3.0**（Everkinetic 线稿）或 **CC BY-SA 4.0**（wger 社区上传）的图片；不使用版权状态不明的图。
- 共选 **59 个常用动作、89 张图**（部分动作显示起始/结束 2 张图）；覆盖胸、背、肩、腿、臀、手臂、腹、有氧/全身。后续补充「绳索肩外旋」（wger exercise 142，gustavo5，CC BY-SA 4.0），别名「肩外扩」；其余暂无合适开放图片的动作本次先不显示图解按钮。
- 图片下载原件后等比缩小（最长边 ≤1000px）并转 WebP（质量 86）；总大小约 2.87 MB。转换属于对原图的改编，仍遵守相同的 CC BY-SA 许可。
- 每张图保存了 wger 图片 id、wger 练习 id、作者、许可、原始 URL；汇总在 [CREDITS.md](../../../public/exercise-guides/CREDITS.md)，应用弹窗底部也显示作者/许可/来源链接。

## 2. 动作细节文字

- 每个图解动作配：3 步动作步骤、1 条呼吸节奏、1–2 条常见错误；必要时加一条「图片为另一版本」的说明（例如图中是弹力带面拉、哑铃臀推、单臂绳索侧平举等）。
- 要点以常见力量训练教学原则整理；并在弹窗底部列出参考来源：
  - [Mayo Clinic：重量训练正确技巧的注意事项](https://www.mayoclinic.org/zh-hans/healthy-lifestyle/fitness/in-depth/weight-training/art-20045842)
  - [ACE Fitness Exercise Library](https://www.acefitness.org/resources/everyone/exercise-library/)
- 文字是通用健身参考，不替代专业教练或医疗建议；弹窗有疼痛/受伤请停止并咨询专业人士的提示。

## 3. 界面

- 训练编辑页中，有图解的动作名字旁新增「动作图解」胶囊按钮；动作「改名」按钮保留。
- 点击打开 `ExerciseGuideModal`（复用 Modal，在移动端底部弹出，内容可滚动）：
  - 顶部：动作部位色标、部位/器械、名称
  - 1–2 张本地 WebP 图，标注「动作示意 1/2」
  - 一句话要点（原有 `exercise.cue`）
  - 动作步骤、呼吸节奏、尽量避开（常见错误）、注意事项
  - 来源与许可、参考来源、免责声明
- 图片路径为 `public/exercise-guides/<exerciseId>-<n>.webp`，用 `import.meta.env.BASE_URL` 拼装，兼容 GitHub Pages 的 `/lianji-fitness/` 子路径。
- `vite.config.ts` 的 `globPatterns` 加入 `webp`，88 张图进入 Service Worker precache，离线也可查看。

## 4. 数据结构与验证

- `src/data/exerciseGuideCredits.ts`：从 wger 元数据生成的每个动作来源/许可映射
- `src/data/exerciseGuides.ts`：手动整理的步骤/呼吸/错误/备注，`getExerciseGuide(exerciseId)` 返回含图片路径和 credit 的 guide
- `Exercise` 新增可选 `aliases`，动作搜索会同时匹配名称和别名；哑铃侧平举别名「肩外展」，绳索肩外旋别名「肩外扩 / 肩外旋 / 外旋」
- 单测：59 个 credit 均有 guide 文本与本地 WebP；114 个测试 / 15 文件
- E2E：`scripts/e2e_v6.py` 打开杠铃卧推图解（2 图、3 步、信用链接），打开坐姿推胸单图，关闭返回；`e2e_pwa.py` 验证离线 fetch 图解 WebP
- 截图：`screenshots/90-v6-exercise-guide.png`、`screenshots/91-v6-exercise-guide-source.png`
