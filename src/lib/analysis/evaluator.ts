import type {
  ActionableCheckItem,
  MotionAnalysisRecord,
  StageId,
} from '../../types/domain';
import { POSE_IDX, type FramePoseDetection, type PoseLandmark } from './poseProvider';

export const ANALYSIS_DISCLAIMER =
  'AI 姿態偵測受雪服厚度、拍攝角度與雪地反光影響，結果僅供自學動作檢核參考，無法取代合格教練現場指導與雪道安全判斷。';

export const DEFAULT_RESHOOT_TIPS: string[] = [
  '建議請雪友在側前方約 45° 跟拍或定點拍攝，讓身體高度佔畫面 1/3～1/2。',
  '避免正逆光對著太陽或大白霧拍攝，雪衣與雪地顏色有對比時骨架偵測最穩定。',
  '單次剪輯 5–15 秒（包含 2–3 個完整轉彎）效果最佳，避免遠景拉太遠。',
];

const CORE_INDICES = [
  POSE_IDX.LEFT_SHOULDER,
  POSE_IDX.RIGHT_SHOULDER,
  POSE_IDX.LEFT_HIP,
  POSE_IDX.RIGHT_HIP,
  POSE_IDX.LEFT_KNEE,
  POSE_IDX.RIGHT_KNEE,
  POSE_IDX.LEFT_ANKLE,
  POSE_IDX.RIGHT_ANKLE,
] as const;

/**
 * 3D world-space knee internal angle threshold (degrees, where 180° = fully straight leg).
 *
 * Biomechanical rationale for snowboarding (CASI basic athletic stance):
 * - Typical active riding stance maintains ~20°–45° of knee flexion (internal hip–knee–ankle
 *   angle ~135°–160°), briefly extending near ~155°–160° during turn-transition unweighting
 *   and flexing down to ~115°–140° through turn apex / pressure absorption.
 * - An average 3D internal angle > 160° (< 20° true flexion across the sampled turn cycle)
 *   genuinely indicates a stiff, straight-legged stance that lacks shock absorption, without
 *   the front/back camera foreshortening artifacts inherent to 2D image-plane projection.
 */
export const KNEE_STRAIGHT_THRESHOLD_3D_DEG = 160;

/**
 * Legacy 2D image-projection fallback threshold when 3D worldLandmarks are unavailable.
 */
export const KNEE_STRAIGHT_THRESHOLD_2D_DEG = 165;

export function calculateAngleDeg(
  a: PoseLandmark,
  b: PoseLandmark,
  c: PoseLandmark
): number {
  const abX = a.x - b.x;
  const abY = a.y - b.y;
  const cbX = c.x - b.x;
  const cbY = c.y - b.y;
  const dot = abX * cbX + abY * cbY;
  const magAB = Math.hypot(abX, abY);
  const magCB = Math.hypot(cbX, cbY);
  if (magAB === 0 || magCB === 0) return 180;
  const cos = Math.min(1, Math.max(-1, dot / (magAB * magCB)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Computes the true 3D internal angle (in degrees) at vertex `b` formed by vectors `b->a` and `b->c`.
 * Intended for metric 3D coordinates such as MediaPipe PoseLandmarker `worldLandmarks`.
 */
export function calculateAngleDeg3D(
  a: PoseLandmark,
  b: PoseLandmark,
  c: PoseLandmark
): number {
  const abX = a.x - b.x;
  const abY = a.y - b.y;
  const abZ = a.z - b.z;
  const cbX = c.x - b.x;
  const cbY = c.y - b.y;
  const cbZ = c.z - b.z;
  const dot = abX * cbX + abY * cbY + abZ * cbZ;
  const magAB = Math.hypot(abX, abY, abZ);
  const magCB = Math.hypot(cbX, cbY, cbZ);
  if (magAB === 0 || magCB === 0) return 180;
  const cos = Math.min(1, Math.max(-1, dot / (magAB * magCB)));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function computeFrameStats(landmarks: PoseLandmark[] | null): {
  avgConfidence: number;
  personHeightRatio: number;
} {
  if (!landmarks || landmarks.length < 29) {
    return { avgConfidence: 0, personHeightRatio: 0 };
  }

  let confSum = 0;
  let minY = 1;
  let maxY = 0;
  for (const idx of CORE_INDICES) {
    const pt = landmarks[idx];
    confSum += pt.visibility;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const nose = landmarks[POSE_IDX.NOSE];
  if (nose && nose.visibility > 0.3 && nose.y < minY) {
    minY = nose.y;
  }

  return {
    avgConfidence: confSum / CORE_INDICES.length,
    personHeightRatio: Math.max(0, maxY - minY),
  };
}

export interface EvaluationDiagnostics {
  kneeAngleMode: '3d' | '2d';
  avgKneeAngleDeg: number;
  avgKneeAngle2DDeg: number;
  avgKneeAngle3DDeg?: number;
}

export interface EvaluationOutput {
  qualityReport: MotionAnalysisRecord['qualityReport'];
  checks: ActionableCheckItem[];
  diagnostics?: EvaluationDiagnostics;
}

/**
 * Evaluates extracted pose detections through QualityGate and SnowboardRuleEvaluator.
 * Always outputs strictly 3 actionable checklist items and honest low-confidence guardrails.
 */
export function evaluateSnowboardPose(
  detections: FramePoseDetection[],
  durationSec: number,
  stageId: StageId
): EvaluationOutput {
  const totalFrames = Math.max(1, detections.length);
  const frameMetrics = detections.map((d) => ({
    ...d,
    ...computeFrameStats(d.landmarks),
  }));

  const validFrames = frameMetrics.filter(
    (f) => f.landmarks !== null && f.avgConfidence >= 0.45
  );
  const validFrameRatio = validFrames.length / totalFrames;

  const avgConfidence =
    validFrames.length > 0
      ? validFrames.reduce((sum, f) => sum + f.avgConfidence, 0) / validFrames.length
      : 0;

  const avgPersonHeightRatio =
    validFrames.length > 0
      ? validFrames.reduce((sum, f) => sum + f.personHeightRatio, 0) / validFrames.length
      : 0;

  const warnings: string[] = [];
  if (durationSec < 2) {
    warnings.push('影片長度過短（少於 2 秒），較難觀察完整轉彎與重心節奏。');
  } else if (durationSec > 30) {
    warnings.push('影片超過 30 秒，抽幀間隔較大；建議先裁切出 5–15 秒單一動作片段。');
  }
  if (validFrameRatio < 0.6) {
    warnings.push(
      `有效偵測影格率偏低（${Math.round(validFrameRatio * 100)}%），部分影格未能穩定辨識完整人體。`
    );
  }
  if (avgConfidence < 0.6) {
    warnings.push(
      `關節偵測信心度偏低（${avgConfidence.toFixed(2)}），寬大雪服、逆光反光或雪霧可能干擾骨架判斷。`
    );
  }
  if (avgPersonHeightRatio < 0.2) {
    warnings.push(
      `人物在畫面中偏小（約佔高度 ${Math.round(avgPersonHeightRatio * 100)}%），建議拉近距離拍攝。`
    );
  }

  const isReliable =
    validFrameRatio >= 0.6 && avgConfidence >= 0.6 && avgPersonHeightRatio >= 0.2;

  if (!isReliable) {
    return {
      qualityReport: {
        isReliable: false,
        validFrameRatio,
        avgConfidence,
        avgPersonHeightRatio,
        warnings,
        reshootTips: DEFAULT_RESHOOT_TIPS,
      },
      checks: [
        {
          id: 'check-knee',
          title: '1. 膝蓋緩衝與基本站姿',
          status: 'unclear',
          observation: '因畫面人物偏小或骨架信心度不足，無法可靠量測膝蓋彎曲角度。',
          actionCue: '請參考下方重拍引導拉近拍攝距離，並確保雙腿與雪板完整入鏡。',
        },
        {
          id: 'check-torso',
          title: '2. 上半身穩定度與對齊',
          status: 'unclear',
          observation: '目前影格受遮擋或光線影響，暫不對肩髖對齊下結論（避免假精準）。',
          actionCue: '建議於側前方 45° 拍攝，讓雪衣與雪面保持清楚對比後重新分析。',
        },
        {
          id: 'check-rhythm',
          title: '3. 重心高低變化節奏',
          status: 'unclear',
          observation: '有效連續影格不足，無法判讀跨幀重心引伸／下壓節奏。',
          actionCue: '錄製 5–15 秒連續 2–3 個轉彎的穩定鏡頭，即可獲得可靠檢核。',
        },
      ],
    };
  }

  // Compute interpretable biomechanical indicators across valid frames
  const kneeAngles2D: number[] = [];
  const kneeAngles3D: number[] = [];
  const shoulderHipTiltDiffs: number[] = [];
  const hipNormalizedYs: number[] = [];

  for (const frame of validFrames) {
    const lm = frame.landmarks!;
    const leftKnee2D = calculateAngleDeg(
      lm[POSE_IDX.LEFT_HIP],
      lm[POSE_IDX.LEFT_KNEE],
      lm[POSE_IDX.LEFT_ANKLE]
    );
    const rightKnee2D = calculateAngleDeg(
      lm[POSE_IDX.RIGHT_HIP],
      lm[POSE_IDX.RIGHT_KNEE],
      lm[POSE_IDX.RIGHT_ANKLE]
    );
    kneeAngles2D.push((leftKnee2D + rightKnee2D) / 2);

    const wlm = frame.worldLandmarks;
    if (wlm && wlm.length >= 29) {
      const leftKnee3D = calculateAngleDeg3D(
        wlm[POSE_IDX.LEFT_HIP],
        wlm[POSE_IDX.LEFT_KNEE],
        wlm[POSE_IDX.LEFT_ANKLE]
      );
      const rightKnee3D = calculateAngleDeg3D(
        wlm[POSE_IDX.RIGHT_HIP],
        wlm[POSE_IDX.RIGHT_KNEE],
        wlm[POSE_IDX.RIGHT_ANKLE]
      );
      kneeAngles3D.push((leftKnee3D + rightKnee3D) / 2);
    }

    const shoulderSlope = Math.abs(
      lm[POSE_IDX.LEFT_SHOULDER].y - lm[POSE_IDX.RIGHT_SHOULDER].y
    );
    const hipSlope = Math.abs(lm[POSE_IDX.LEFT_HIP].y - lm[POSE_IDX.RIGHT_HIP].y);
    shoulderHipTiltDiffs.push(Math.abs(shoulderSlope - hipSlope));

    const midHipY = (lm[POSE_IDX.LEFT_HIP].y + lm[POSE_IDX.RIGHT_HIP].y) / 2;
    const midAnkleY = (lm[POSE_IDX.LEFT_ANKLE].y + lm[POSE_IDX.RIGHT_ANKLE].y) / 2;
    const relativeHipHeight =
      frame.personHeightRatio > 0
        ? (midAnkleY - midHipY) / frame.personHeightRatio
        : 0.45;
    hipNormalizedYs.push(relativeHipHeight);
  }

  const avgKneeAngle2D =
    kneeAngles2D.reduce((s, v) => s + v, 0) / Math.max(1, kneeAngles2D.length);
  const use3DKnee = kneeAngles3D.length > 0;
  const avgKneeAngle3D = use3DKnee
    ? kneeAngles3D.reduce((s, v) => s + v, 0) / kneeAngles3D.length
    : undefined;
  const avgKneeAngle = use3DKnee ? avgKneeAngle3D! : avgKneeAngle2D;
  const kneeThreshold = use3DKnee
    ? KNEE_STRAIGHT_THRESHOLD_3D_DEG
    : KNEE_STRAIGHT_THRESHOLD_2D_DEG;

  const avgTiltDiff =
    shoulderHipTiltDiffs.reduce((s, v) => s + v, 0) /
    Math.max(1, shoulderHipTiltDiffs.length);
  const hipRange =
    hipNormalizedYs.length >= 2
      ? Math.max(...hipNormalizedYs) - Math.min(...hipNormalizedYs)
      : 0;

  // Intuitive rounded metrics for Green Zone visual bars (no fake decimals)
  const kneeFlexionDeg = Math.max(0, Math.round(180 - avgKneeAngle));
  const kneeGreenMin = use3DKnee ? 20 : 15;
  const kneeMetric = {
    value: kneeFlexionDeg,
    scaleMin: 0,
    scaleMax: 70,
    greenMin: kneeGreenMin,
    greenMax: 55,
    valueLabel: `屈膝約 ${kneeFlexionDeg}°`,
    rangeLabel: `安全綠區 ${kneeGreenMin}°–55°`,
  };

  // Check 1: Knee Flexion (prefers 3D worldLandmarks to avoid front/back camera projection bias)
  const kneeCheck: ActionableCheckItem =
    avgKneeAngle > kneeThreshold
      ? {
          id: 'check-knee',
          title: '1. 膝蓋緩衝與基本站姿',
          status: 'adjust',
          observation: '多數關鍵影格中雙腿接近打直，遇不平雪面或換刃時較容易失衡。',
          actionCue: '下趟起滑前刻意微屈膝約 20°–30°，感覺脛骨輕靠鞋舌、像避震器一樣有彈性。',
          metric: kneeMetric,
        }
      : {
          id: 'check-knee',
          title: '1. 膝蓋緩衝與基本站姿',
          status: 'good',
          observation: '關鍵影格中雙膝保有清楚的彎曲緩衝空間，基礎運動站姿穩定。',
          actionCue: '維持目前的膝蓋彈性，特別在下午亂雪或陡坡換刃時持續用膝蓋吸震。',
          metric: kneeMetric,
        };

  const torsoTiltPct = Math.max(0, Math.round(avgTiltDiff * 100));
  const torsoMetric = {
    value: torsoTiltPct,
    scaleMin: 0,
    scaleMax: 20,
    greenMin: 0,
    greenMax: 8,
    valueLabel: `肩髖偏移約 ${torsoTiltPct}%`,
    rangeLabel: '安全綠區 ≤ 8%',
  };

  // Check 2: Upper-body Stability / Alignment
  const torsoCheck: ActionableCheckItem =
    avgTiltDiff > 0.08
      ? {
          id: 'check-torso',
          title: '2. 上半身穩定度與對齊',
          status: 'adjust',
          observation: '肩線與骨盆線在部分影格傾角差異較明顯，可能有上半身代償擺動或折腰現象。',
          actionCue: '下趟試著「雙手輕貼褲縫」滑 3 個彎，用視線與前膝帶領轉向、減少手臂亂甩。',
          metric: torsoMetric,
        }
      : {
          id: 'check-torso',
          title: '2. 上半身穩定度與對齊',
          status: 'good',
          observation: '肩線與骨盆線整體協調穩定，沒有出現劇烈甩肩或過度折腰。',
          actionCue: '繼續保持安靜的上半身，讓視線比板頭提早半拍看向「下一個彎」的方向。',
          metric: torsoMetric,
        };

  // Check 3: Stage-aware Vertical Rhythm
  const isDynamicStage =
    stageId === 'stage-6-active-edge' ||
    stageId === 'stage-7-basic-carving' ||
    stageId === 'stage-8-switch-butter';

  const rhythmPct = Math.max(0, Math.round(hipRange * 100));

  let rhythmCheck: ActionableCheckItem;
  if (isDynamicStage) {
    const dynamicMetric = {
      value: rhythmPct,
      scaleMin: 0,
      scaleMax: 35,
      greenMin: 6,
      greenMax: 30,
      valueLabel: `重心起伏約 ${rhythmPct}%`,
      rangeLabel: '動能綠區 ≥ 6%',
    };
    rhythmCheck =
      hipRange < 0.06
        ? {
            id: 'check-rhythm',
            title: '3. 引伸／下壓重心節奏',
            status: 'adjust',
            observation: '跨幀骨盆高低變化偏小，換刃過程較偏向固定高度平移。',
            actionCue: '換刃瞬間試著加入「向上引伸減重 → 入彎屈膝下壓」的節奏，長滑道會省力很多。',
            metric: dynamicMetric,
          }
        : {
            id: 'check-rhythm',
            title: '3. 引伸／下壓重心節奏',
            status: 'good',
            observation: '跨幀可觀察到明確的重心高低起伏，代表換刃與入彎有做出減壓／加壓節奏。',
            actionCue: '可進一步留意在換刃「過滾落線前」就完成重心轉移，讓出彎銜接更流暢。',
            metric: dynamicMetric,
          };
  } else {
    const stableMetric = {
      value: rhythmPct,
      scaleMin: 0,
      scaleMax: 35,
      greenMin: 0,
      greenMax: 22,
      valueLabel: `重心起伏約 ${rhythmPct}%`,
      rangeLabel: '穩定綠區 ≤ 22%',
    };
    rhythmCheck =
      hipRange > 0.22
        ? {
            id: 'check-rhythm',
            title: '3. 重心穩定度控制',
            status: 'adjust',
            observation: '跨幀重心高度起伏較劇烈，可能是遇加速時緊張急站或急蹲。',
            actionCue: '在基礎與控速階段先求「重心平順穩定」，把 60% 重量放心交給前腳。',
            metric: stableMetric,
          }
        : {
            id: 'check-rhythm',
            title: '3. 重心穩定度控制',
            status: 'good',
            observation: '整體重心高度變化平順可控，沒有突然急起急落的失衡跡象。',
            actionCue: '保持這個穩定感，試著在每個彎收尾時多關一點彎來自然控速。',
            metric: stableMetric,
          };
  }

  return {
    qualityReport: {
      isReliable: true,
      validFrameRatio,
      avgConfidence,
      avgPersonHeightRatio,
      warnings,
      reshootTips: DEFAULT_RESHOOT_TIPS,
    },
    checks: [kneeCheck, torsoCheck, rhythmCheck],
    diagnostics: {
      kneeAngleMode: use3DKnee ? '3d' : '2d',
      avgKneeAngleDeg: avgKneeAngle,
      avgKneeAngle2DDeg: avgKneeAngle2D,
      avgKneeAngle3DDeg: avgKneeAngle3D,
    },
  };
}
