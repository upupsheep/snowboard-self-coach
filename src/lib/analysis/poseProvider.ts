export interface PoseLandmark {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  z: number;
  visibility: number; // 0..1 confidence
}

export interface PoseDetectionResult {
  landmarks: PoseLandmark[];
  /** Optional 3D real-world coordinates in meters (hip-centered), when supported by the provider. */
  worldLandmarks?: PoseLandmark[];
}

export interface FramePoseDetection {
  timestampSec: number;
  landmarks: PoseLandmark[] | null;
  /** Optional 3D real-world coordinates in meters (hip-centered), used for view-invariant joint angles. */
  worldLandmarks?: PoseLandmark[] | null;
}

export interface PoseProvider {
  readonly name: string;
  init(onStatus?: (message: string) => void): Promise<void>;
  detectImage(source: HTMLCanvasElement): Promise<PoseDetectionResult | null>;
  dispose(): void;
}

/**
 * Core MediaPipe BlazePose 33-landmark indices used for snowboard biomechanics.
 */
export const POSE_IDX = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export const SKELETON_CONNECTIONS: [number, number][] = [
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_ELBOW],
  [POSE_IDX.LEFT_ELBOW, POSE_IDX.LEFT_WRIST],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_ELBOW],
  [POSE_IDX.RIGHT_ELBOW, POSE_IDX.RIGHT_WRIST],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE],
  [POSE_IDX.LEFT_KNEE, POSE_IDX.LEFT_ANKLE],
  [POSE_IDX.RIGHT_HIP, POSE_IDX.RIGHT_KNEE],
  [POSE_IDX.RIGHT_KNEE, POSE_IDX.RIGHT_ANKLE],
];
