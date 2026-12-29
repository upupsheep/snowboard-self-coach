import type { PoseLandmark, PoseProvider } from './poseProvider';

const WASM_ROOT =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export class MediaPipePoseProvider implements PoseProvider {
  readonly name = 'mediapipe-pose-lite';
  private landmarker: {
    detect: (image: HTMLCanvasElement) => {
      landmarks?: Array<Array<{ x: number; y: number; z: number; visibility?: number }>>;
    };
    close: () => void;
  } | null = null;

  async init(onStatus?: (message: string) => void): Promise<void> {
    if (this.landmarker) return;

    onStatus?.('正在載入瀏覽器端姿態偵測引擎（首次需下載約 5MB 模型）...');
    const vision = await import('@mediapipe/tasks-vision');
    const filesetResolver = await vision.FilesetResolver.forVisionTasks(WASM_ROOT);

    onStatus?.('正在初始化骨架模型...');
    this.landmarker = await vision.PoseLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'IMAGE',
      numPoses: 1,
      minPoseDetectionConfidence: 0.45,
      minPosePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });
  }

  async detectImage(source: HTMLCanvasElement): Promise<PoseLandmark[] | null> {
    if (!this.landmarker) {
      throw new Error('PoseLandmarker 尚未初始化');
    }
    const result = this.landmarker.detect(source);
    const firstPose = result.landmarks?.[0];
    if (!firstPose || firstPose.length < 29) {
      return null;
    }
    return firstPose.map((pt) => ({
      x: pt.x,
      y: pt.y,
      z: pt.z,
      visibility: typeof pt.visibility === 'number' ? pt.visibility : 0.5,
    }));
  }

  dispose(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
  }
}
