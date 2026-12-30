import type { StageId } from '../types/domain';

export interface GoldenStageReference {
  stageId: StageId;
  title: string;
  channel: string;
  videoId: string;
  /** Optional start timestamp (seconds) jumping directly to the standard riding demo. */
  startSec: number;
  /** Badge text shown on the collapsible reference header. */
  sourceBadge: string;
  /** Offline-readable biomechanical focus cue describing what to watch in the reference. */
  watchFocus: string;
}

export const GOLDEN_REFERENCES: Record<StageId, GoldenStageReference> = {
  'stage-1-falling-leaf': {
    stageId: 'stage-1-falling-leaf',
    title: '前後落葉飄一次搞懂',
    channel: 'i滑雪',
    videoId: 'DmoE6Zltmf4',
    startSec: 0,
    sourceBadge: '官方示範',
    watchFocus:
      '觀察雪鞋壓舌（前刃）與微蹲坐椅（後刃）時，雙膝保持微彎彈性而不打直，重心穩穩落在雪板正上方。',
  },
  'stage-2-j-turn': {
    stageId: 'stage-2-j-turn',
    title: 'Edge Control Drills (含 J-Turn)',
    channel: 'Malcolm Moore',
    videoId: 'J2HYpOV-nYM',
    startSec: 0,
    sourceBadge: '官方示範',
    watchFocus:
      '觀察板頭直指山下加速時，上半身仍保持穩定、重心留在前腳不後仰，順暢切刃煞停。',
  },
  'stage-3-c-turn': {
    stageId: 'stage-3-c-turn',
    title: 'C-Turn 秘訣——輕鬆透過慣性換刃',
    channel: 'Uncle Perry',
    videoId: 'Q4qjdYLKZ1w',
    startSec: 0,
    sourceBadge: '官方示範',
    watchFocus:
      '觀察跨過滾落線時肩線與骨盆同步帶領轉向，不用後腳硬甩板尾。',
  },
  'stage-4-s-turn': {
    stageId: 'stage-4-s-turn',
    title: 'CASI Level 1：Beginner S-Turns 標準示範',
    channel: 'CASI-ACMS',
    videoId: 'lfZo8pI1FJE',
    startSec: 95,
    sourceBadge: 'CASI 標準示範 · 1:35',
    watchFocus:
      '觀察連續 S Turn 換刃過程中雙膝保持彈性緩衝、肩線與骨盆線安靜對齊雪板，無劇烈甩肩。',
  },
  'stage-5-speed-control': {
    stageId: 'stage-5-speed-control',
    title: 'CASI Evaluation：Intermediate Sliding Turns',
    channel: 'CASI-ACMS',
    videoId: 'qu61R84NhDQ',
    startSec: 121,
    sourceBadge: 'CASI 標準示範 · 2:01',
    watchFocus:
      '觀察完整關彎（C 字收尾）自然控速，整個轉彎過程重心高低平順穩定、不急起急落。',
  },
  'stage-6-active-edge': {
    stageId: 'stage-6-active-edge',
    title: 'Learn UP Unweighted Turns（引伸減重）',
    channel: 'Malcolm Moore',
    videoId: 'qKwnqWxKqf0',
    startSec: 0,
    sourceBadge: '官方示範',
    watchFocus:
      '觀察換刃瞬間向上引伸減壓、入彎後屈膝下壓的清晰垂直重心節奏，讓換刃更省力流暢。',
  },
  'stage-7-basic-carving': {
    stageId: 'stage-7-basic-carving',
    title: 'CASI Riding Tips：Carving 刻滑標準示範',
    channel: 'CASI-ACMS',
    videoId: 'DOnr-fw_fpc',
    startSec: 169,
    sourceBadge: 'CASI 標準示範 · 2:49',
    watchFocus:
      '觀察過滾落線前完成換刃立刃，透過屈膝傾角走細雪痕，同時展現明確的重心高低節奏。',
  },
  'stage-8-switch-butter': {
    stageId: 'stage-8-switch-butter',
    title: 'How To Ride In The Buttering Position',
    channel: 'Snowboard Addiction',
    videoId: '8fdkOztGdoo',
    startSec: 0,
    sourceBadge: '官方示範',
    watchFocus:
      '觀察反腳與平花壓板時以膝蓋與髖部主動移動重心，上半身保持平衡不胡亂揮手。',
  },
};

export function getGoldenReference(stageId: StageId): GoldenStageReference {
  return GOLDEN_REFERENCES[stageId];
}
