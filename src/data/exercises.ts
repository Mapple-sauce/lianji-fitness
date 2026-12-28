import type { Exercise } from '../types'

/**
 * Built-in exercise library, v1.
 * Every exercise belongs to exactly one primary body part so statistics never double count.
 */
export const EXERCISES: Exercise[] = [
  // 胸
  { id: 'barbell-bench-press', name: '杠铃卧推', primaryBodyPart: 'chest', equipment: 'barbell', cue: '肩胛贴稳凳面，双脚踩实，杠铃落向上胸。' },
  { id: 'dumbbell-bench-press', name: '哑铃卧推', primaryBodyPart: 'chest', equipment: 'dumbbell', cue: '肘部与躯干约成 45°，推起时双臂向中间靠拢。' },
  { id: 'incline-barbell-bench-press', name: '上斜杠铃卧推', primaryBodyPart: 'chest', equipment: 'barbell', cue: '凳子调到约 30°，下落到上胸位置。' },
  { id: 'incline-dumbbell-press', name: '上斜哑铃卧推', primaryBodyPart: 'chest', equipment: 'dumbbell', cue: '凳子约 30°，哑铃下放到胸部两侧。' },
  { id: 'push-up', name: '俯卧撑', primaryBodyPart: 'chest', equipment: 'bodyweight', cue: '身体保持一条直线，胸部接近地面再推起。' },
  { id: 'incline-push-up', name: '上斜俯卧撑', primaryBodyPart: 'chest', equipment: 'bodyweight', cue: '双手撑在稳固的高处，身体保持一条直线。' },
  { id: 'cable-fly', name: '绳索夹胸', primaryBodyPart: 'chest', equipment: 'machine', cue: '肘部微屈固定，双臂向胸前合拢。' },
  { id: 'pec-deck', name: '蝴蝶机夹胸', primaryBodyPart: 'chest', equipment: 'machine', cue: '肩胛贴住靠垫，用胸部力量夹合。' },
  { id: 'dips', name: '双杠臂屈伸', primaryBodyPart: 'chest', equipment: 'bodyweight', cue: '身体前倾更练胸，肩部不适时停止。' },
  { id: 'machine-chest-press', name: '坐姿推胸', primaryBodyPart: 'chest', equipment: 'machine', cue: '把座椅调到把手与胸中束同高，肩胛后收；向前推至手臂接近伸直，再慢慢回放。' },
  { id: 'dumbbell-fly', name: '哑铃飞鸟', primaryBodyPart: 'chest', equipment: 'dumbbell', cue: '仰卧，肘部微屈固定，哑铃沿弧线向两侧打开，再用胸部力量夹回。' },

  // 背
  { id: 'pull-up', name: '引体向上', primaryBodyPart: 'back', equipment: 'bodyweight', cue: '先沉肩再拉，胸口努力靠近横杠。' },
  { id: 'lat-pulldown', name: '高位下拉', primaryBodyPart: 'back', equipment: 'machine', cue: '握距略宽于肩，肘部向下拉向身体两侧。' },
  { id: 'seated-cable-row', name: '坐姿划船', primaryBodyPart: 'back', equipment: 'machine', cue: '挺胸收肩胛，把把手拉向腹部。' },
  { id: 'one-arm-dumbbell-row', name: '单臂哑铃划船', primaryBodyPart: 'back', equipment: 'dumbbell', cue: '背部保持平直，肘部贴着身体向后拉。' },
  { id: 'barbell-row', name: '杠铃划船', primaryBodyPart: 'back', equipment: 'barbell', cue: '髋部后移俯身，杠铃拉向下腹。' },
  { id: 'face-pull', name: '绳索面拉', primaryBodyPart: 'back', equipment: 'machine', cue: '拉向面部，双手外旋，感受上背和肩后束。' },
  { id: 'straight-arm-pulldown', name: '直臂下压', primaryBodyPart: 'back', equipment: 'machine', cue: '手臂微屈固定，用背阔肌把把手压向大腿。' },

  // 肩
  { id: 'overhead-press', name: '杠铃肩上推举', primaryBodyPart: 'shoulders', equipment: 'barbell', cue: '核心收紧，杠铃从锁骨上方推到头顶。' },
  { id: 'dumbbell-shoulder-press', name: '哑铃肩推', primaryBodyPart: 'shoulders', equipment: 'dumbbell', cue: '手肘略向前，哑铃从耳侧向上推。' },
  { id: 'lateral-raise', name: '哑铃侧平举', primaryBodyPart: 'shoulders', equipment: 'dumbbell', cue: '手臂微屈，肘部略低于手，平举到肩高。', aliases: ['肩外展', '侧举'] },
  { id: 'rear-delt-fly', name: '俯身反向飞鸟', primaryBodyPart: 'shoulders', equipment: 'dumbbell', cue: '俯身挺胸，双臂向两侧打开。' },
  { id: 'pike-push-up', name: '折刀俯卧撑', primaryBodyPart: 'shoulders', equipment: 'bodyweight', cue: '臀部抬高成倒 V 形，头顶向地面下落。' },
  { id: 'machine-shoulder-press', name: '器械肩推', primaryBodyPart: 'shoulders', equipment: 'machine', cue: '背部贴稳靠垫，沿轨道向上推。' },
  { id: 'shoulder-external-rotation', name: '绳索肩外旋', primaryBodyPart: 'shoulders', equipment: 'machine', cue: '上臂贴住身体，屈肘约 90°；前臂绕肘向外旋转，肩胛保持下沉。', aliases: ['肩外旋', '肩外扩', '外旋'] },
  { id: 'dumbbell-front-raise', name: '哑铃前平举', primaryBodyPart: 'shoulders', equipment: 'dumbbell', cue: '双手持哑铃在身前，手肘微屈，平举到肩高后控制下放。' },
  { id: 'cable-lateral-raise', name: '绳索侧平举', primaryBodyPart: 'shoulders', equipment: 'machine', cue: '侧身站立，肘部微屈固定，手臂沿身体侧面抬到肩高。' },
  { id: 'reverse-pec-deck', name: '反向蝴蝶机', primaryBodyPart: 'shoulders', equipment: 'machine', cue: '面朝靠垫，手握把手，用肩后束把双臂向两侧打开。' },

  // 腿
  { id: 'barbell-squat', name: '杠铃深蹲', primaryBodyPart: 'legs', equipment: 'barbell', cue: '双脚踩稳，膝盖朝脚尖方向，蹲到大腿接近平行。' },
  { id: 'goblet-squat', name: '高脚杯深蹲', primaryBodyPart: 'legs', equipment: 'dumbbell', cue: '双手抱哑铃于胸前，膝盖向外，保持背部挺直。' },
  { id: 'bodyweight-squat', name: '徒手深蹲', primaryBodyPart: 'legs', equipment: 'bodyweight', cue: '双脚与肩同宽，向后坐髋，膝盖别内扣。' },
  { id: 'leg-press', name: '腿举', primaryBodyPart: 'legs', equipment: 'machine', cue: '下放时腰背贴住靠垫，膝盖不要锁死。' },
  { id: 'bodyweight-lunge', name: '徒手箭步蹲', primaryBodyPart: 'legs', equipment: 'bodyweight', cue: '迈一步下蹲，前后膝都朝脚尖方向。' },
  { id: 'dumbbell-lunge', name: '哑铃箭步蹲', primaryBodyPart: 'legs', equipment: 'dumbbell', cue: '双手各持哑铃，迈步下蹲，躯干保持直立。' },
  { id: 'bulgarian-split-squat', name: '保加利亚分腿蹲', primaryBodyPart: 'legs', equipment: 'dumbbell', cue: '后脚搭在凳上，前腿发力站起。' },
  { id: 'leg-curl', name: '俯卧腿弯举', primaryBodyPart: 'legs', equipment: 'machine', cue: '髋部贴住垫子，只让小腿向上弯起。' },
  { id: 'leg-extension', name: '腿屈伸', primaryBodyPart: 'legs', equipment: 'machine', cue: '膝盖对准转轴，向前踢起，慢慢放下。' },
  { id: 'calf-raise', name: '站姿提踵', primaryBodyPart: 'legs', equipment: 'bodyweight', cue: '脚跟尽量抬高，在最高点停一下。' },
  { id: 'hack-squat', name: '哈克深蹲', primaryBodyPart: 'legs', equipment: 'machine', cue: '背和髋贴稳靠垫，双脚踩实，屈膝下蹲到底部后推起。' },
  { id: 'seated-leg-curl', name: '坐姿腿弯举', primaryBodyPart: 'legs', equipment: 'machine', cue: '大腿固定，脚踝勾住滚垫，把脚跟向臀部方向弯起。' },

  // 臀
  { id: 'barbell-romanian-deadlift', name: '杠铃罗马尼亚硬拉', primaryBodyPart: 'glutes', equipment: 'barbell', cue: '微屈膝，髋部向后推，杠铃贴着腿下放。' },
  { id: 'dumbbell-romanian-deadlift', name: '哑铃罗马尼亚硬拉', primaryBodyPart: 'glutes', equipment: 'dumbbell', cue: '膝盖微屈，臀部向后推，感受大腿后侧。' },
  { id: 'hip-thrust', name: '杠铃臀推', primaryBodyPart: 'glutes', equipment: 'barbell', cue: '上背靠凳，臀部向上顶起，顶端夹紧臀部。' },
  { id: 'glute-bridge', name: '臀桥', primaryBodyPart: 'glutes', equipment: 'bodyweight', cue: '脚掌踩实，臀部向上顶，顶端停一下。' },
  { id: 'glute-kickback', name: '跪姿后踢腿', primaryBodyPart: 'glutes', equipment: 'bodyweight', cue: '跪姿四点支撑，腿向后上方踢，别塌腰。' },

  // 手臂
  { id: 'dumbbell-curl', name: '哑铃弯举', primaryBodyPart: 'arms', equipment: 'dumbbell', cue: '肘部贴近身体固定，只弯举前臂。' },
  { id: 'hammer-curl', name: '锤式弯举', primaryBodyPart: 'arms', equipment: 'dumbbell', cue: '拳心相对，肘部固定地向上弯举。' },
  { id: 'barbell-curl', name: '杠铃弯举', primaryBodyPart: 'arms', equipment: 'barbell', cue: '握距与肩同宽，肘部别前后晃。' },
  { id: 'triceps-pushdown', name: '绳索三头下压', primaryBodyPart: 'arms', equipment: 'machine', cue: '肘部贴近身体固定，前臂向下压到伸直。' },
  { id: 'overhead-triceps-extension', name: '杠铃仰卧臂屈伸', primaryBodyPart: 'arms', equipment: 'barbell', cue: '仰卧屈肘，让杠铃落向额头，再伸肘推起。' },
  { id: 'dumbbell-overhead-triceps-extension', name: '哑铃颈后臂屈伸', primaryBodyPart: 'arms', equipment: 'dumbbell', cue: '双手捧一个哑铃，在颈后屈伸肘部。' },
  { id: 'bench-dips', name: '凳上反屈伸', primaryBodyPart: 'arms', equipment: 'bodyweight', cue: '双手撑在身后凳沿，屈肘下放，肩前侧放松。' },
  { id: 'close-grip-bench-press', name: '窄距卧推', primaryBodyPart: 'arms', equipment: 'barbell', cue: '双手略窄于肩，肘部贴近身体推起。' },

  // 核心
  { id: 'crunch', name: '卷腹', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '下背贴地，用腹部把上背卷起。' },
  { id: 'hanging-leg-raise', name: '悬垂举腿', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '肩背收紧，骨盆向上卷起，别只抬大腿。' },
  { id: 'russian-twist', name: '俄罗斯转体', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '身体后倾，双手左右转动，不要弓背。' },
  { id: 'dead-bug', name: '死虫式', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '腰背贴地，对侧手脚缓慢伸直放下。' },
  { id: 'cable-crunch', name: '绳索卷腹', primaryBodyPart: 'core', equipment: 'machine', cue: '跪姿，用腹部把绳索卷向膝盖。' },
  { id: 'mountain-climber', name: '登山跑', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '手撑地，膝盖交替向胸部靠近，核心收紧。' },
  { id: 'plank', name: '平板支撑', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '前臂撑地，身体从头到脚保持一条直线；每组的保持秒数可填在次数栏。' },
  { id: 'side-plank', name: '侧平板支撑', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '侧卧前臂撑地，髋部抬起，身体保持一条直线；次数栏可填保持秒数。' },
  { id: 'lying-leg-raise', name: '仰卧举腿', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '仰卧，下背贴地，双腿并拢向上抬到接近垂直，再慢慢下放。' },
  { id: 'reverse-crunch', name: '反向卷腹', primaryBodyPart: 'core', equipment: 'bodyweight', cue: '仰卧屈膝，用下腹把骨盆向胸口卷起，腰部保持发力。' },
  { id: 'ab-wheel', name: '健腹轮', primaryBodyPart: 'core', equipment: 'other', cue: '双膝跪地握轮，从膝向前缓慢推出，再靠腹部收回，别塌腰。' },

  // 有氧 / 全身
  { id: 'jumping-jacks', name: '开合跳', primaryBodyPart: 'cardio', equipment: 'bodyweight', cue: '脚开合跳动，双手同步上举。' },
  { id: 'burpee', name: '波比跳', primaryBodyPart: 'full_body', equipment: 'bodyweight', cue: '下蹲撑地、跳成平板、收回站起向上跳。' },
  { id: 'jumping-rope', name: '跳绳', primaryBodyPart: 'cardio', equipment: 'other', cue: '轻跳，用手腕摇绳，落地轻。' },
  { id: 'kettlebell-swing', name: '壶铃摆荡', primaryBodyPart: 'full_body', equipment: 'other', cue: '髋部后移再用力向前顶，壶铃摆到胸口高度。' },
  { id: 'walk', name: '快走', primaryBodyPart: 'cardio', equipment: 'bodyweight', cue: '抬头挺胸，保持能说话但略喘的节奏。' },
]

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((exercise) => [exercise.id, exercise]),
)
