import { describe, expect, it } from 'vitest';
import {
  calculateAngleDeg,
  calculateAngleDeg3D,
  evaluateSnowboardPose,
} from '../lib/analysis/evaluator';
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
    expect(result.checks.every((c) => c.metric === undefined)).toBe(true);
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
    expect(result.diagnostics?.kneeAngleMode).toBe('2d');
    expect(result.checks.every((c) => c.metric !== undefined)).toBe(true);
    // Stage 6 (dynamic) uses dynamic rhythm Green Zone (>= 6%)
    expect(result.checks[2].metric?.greenMin).toBe(6);
    expect(result.checks[2].metric?.rangeLabel).toContain('動能綠區');
  });

  it('uses 3D worldLandmarks to measure depth-axis knee flexion accurately when 2D projection looks straight', () => {
    // Front-facing camera: knee bends forward in Z (depth), while X/Y aligns vertically (2D = 180°)
    const hip = { x: 0, y: 0, z: 0, visibility: 0.95 };
    const knee = { x: 0, y: 0.4, z: -0.14, visibility: 0.95 };
    const ankle = { x: 0, y: 0.8, z: 0, visibility: 0.95 };

    expect(calculateAngleDeg(hip, knee, ankle)).toBeCloseTo(180, 1);
    const angle3D = calculateAngleDeg3D(hip, knee, ankle);
    expect(angle3D).toBeGreaterThan(135);
    expect(angle3D).toBeLessThan(150);

    const makeWorldPose = (kneeZOffset: number): PoseLandmark[] => {
      const pts: PoseLandmark[] = Array.from({ length: 33 }, () => ({
        x: 0,
        y: 0,
        z: 0,
        visibility: 0.92,
      }));
      pts[POSE_IDX.LEFT_HIP] = { x: -0.12, y: 0, z: 0, visibility: 0.92 };
      pts[POSE_IDX.RIGHT_HIP] = { x: 0.12, y: 0, z: 0, visibility: 0.92 };
      pts[POSE_IDX.LEFT_KNEE] = { x: -0.12, y: 0.42, z: kneeZOffset, visibility: 0.92 };
      pts[POSE_IDX.RIGHT_KNEE] = { x: 0.12, y: 0.42, z: kneeZOffset, visibility: 0.92 };
      pts[POSE_IDX.LEFT_ANKLE] = { x: -0.12, y: 0.84, z: 0, visibility: 0.92 };
      pts[POSE_IDX.RIGHT_ANKLE] = { x: 0.12, y: 0.84, z: 0, visibility: 0.92 };
      return pts;
    };

    // 2D landmarks look completely straight (kneeOffset: 0), but 3D worldLandmarks have ~35° flexion
    const flexedDetections: FramePoseDetection[] = Array.from({ length: 8 }, (_, idx) => ({
      timestampSec: idx + 1,
      landmarks: makePose({ visibility: 0.92, heightScale: 0.55, kneeOffset: 0 }),
      worldLandmarks: makeWorldPose(-0.14),
    }));

    const flexedResult = evaluateSnowboardPose(flexedDetections, 9, 'stage-4-s-turn');
    expect(flexedResult.qualityReport.isReliable).toBe(true);
    expect(flexedResult.diagnostics?.kneeAngleMode).toBe('3d');
    expect(flexedResult.diagnostics?.avgKneeAngle2DDeg).toBeGreaterThan(175);
    expect(flexedResult.diagnostics?.avgKneeAngle3DDeg).toBeLessThan(150);
    expect(flexedResult.checks[0].status).toBe('good');
    expect(flexedResult.checks[0].metric?.greenMin).toBe(20);
    expect(flexedResult.checks[0].metric?.value).toBeGreaterThanOrEqual(30);
    // Stage 4 (stable) uses stable rhythm Green Zone (<= 22%)
    expect(flexedResult.checks[2].metric?.greenMax).toBe(22);
    expect(flexedResult.checks[2].metric?.rangeLabel).toContain('穩定綠區');

    // Truly straight legs in 3D (> 160°) must still trigger 'adjust'
    const straightDetections: FramePoseDetection[] = Array.from({ length: 8 }, (_, idx) => ({
      timestampSec: idx + 1,
      landmarks: makePose({ visibility: 0.92, heightScale: 0.55, kneeOffset: 0 }),
      worldLandmarks: makeWorldPose(-0.02),
    }));

    const straightResult = evaluateSnowboardPose(straightDetections, 9, 'stage-4-s-turn');
    expect(straightResult.qualityReport.isReliable).toBe(true);
    expect(straightResult.diagnostics?.kneeAngleMode).toBe('3d');
    expect(straightResult.diagnostics?.avgKneeAngle3DDeg).toBeGreaterThan(165);
    expect(straightResult.checks[0].status).toBe('adjust');
  });
});
