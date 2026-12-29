import { describe, expect, it } from 'vitest';
import { evaluateSnowboardPose } from '../lib/analysis/evaluator';
import {
  POSE_IDX,
  type FramePoseDetection,
  type PoseLandmark,
} from '../lib/analysis/poseProvider';

function makePose(options: {
  visibility: number;
  heightScale: number;
  kneeOffset: number;
  hipDrop?: number;
}): PoseLandmark[] {
  const pts: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: options.visibility,
  }));
  const topY = 0.2 + (options.hipDrop ?? 0);
  const h = options.heightScale;
  pts[POSE_IDX.NOSE] = { x: 0.5, y: topY, z: 0, visibility: options.visibility };
  pts[POSE_IDX.LEFT_SHOULDER] = { x: 0.44, y: topY + h * 0.18, z: 0, visibility: options.visibility };
  pts[POSE_IDX.RIGHT_SHOULDER] = { x: 0.56, y: topY + h * 0.18, z: 0, visibility: options.visibility };
  pts[POSE_IDX.LEFT_HIP] = { x: 0.46, y: topY + h * 0.48, z: 0, visibility: options.visibility };
  pts[POSE_IDX.RIGHT_HIP] = { x: 0.54, y: topY + h * 0.48, z: 0, visibility: options.visibility };
  pts[POSE_IDX.LEFT_KNEE] = { x: 0.45 + options.kneeOffset, y: topY + h * 0.74, z: 0, visibility: options.visibility };
  pts[POSE_IDX.RIGHT_KNEE] = { x: 0.55 + options.kneeOffset, y: topY + h * 0.74, z: 0, visibility: options.visibility };
  pts[POSE_IDX.LEFT_ANKLE] = { x: 0.45, y: topY + h, z: 0, visibility: options.visibility };
  pts[POSE_IDX.RIGHT_ANKLE] = { x: 0.55, y: topY + h, z: 0, visibility: options.visibility };
  return pts;
}

describe('QualityGate and 3-point snowboard pose evaluator', () => {
  it('triggers low-confidence warning and unclear statuses when visibility or person size is too low', () => {
    const detections: FramePoseDetection[] = Array.from({ length: 8 }, (_, idx) => ({
      timestampSec: idx + 1,
      landmarks:
        idx < 3
          ? makePose({ visibility: 0.35, heightScale: 0.12, kneeOffset: 0.02 })
          : null,
    }));

    const result = evaluateSnowboardPose(detections, 8, 'stage-5-speed-control');
    expect(result.qualityReport.isReliable).toBe(false);
    expect(result.qualityReport.warnings.length).toBeGreaterThan(0);
    expect(result.qualityReport.reshootTips.length).toBeGreaterThan(0);
    expect(result.checks).toHaveLength(3);
    expect(result.checks.every((c) => c.status === 'unclear')).toBe(true);
  });

  it('produces 3 actionable checks when pose detection meets QualityGate thresholds', () => {
    const detections: FramePoseDetection[] = Array.from({ length: 8 }, (_, idx) => ({
      timestampSec: idx + 1,
      landmarks: makePose({
        visibility: 0.88,
        heightScale: 0.55,
        kneeOffset: 0.08,
        hipDrop: idx % 2 === 0 ? 0.01 : 0.08,
      }),
    }));

    const result = evaluateSnowboardPose(detections, 9, 'stage-6-active-edge');
    expect(result.qualityReport.isReliable).toBe(true);
    expect(result.checks).toHaveLength(3);
    expect(result.checks[0].status).toBe('good');
    expect(result.checks[1].status).toBe('good');
  });
});
