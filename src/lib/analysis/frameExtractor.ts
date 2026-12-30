import { SKELETON_CONNECTIONS, type PoseLandmark } from './poseProvider';

export interface ExtractedVideoInfo {
  durationSec: number;
  width: number;
  height: number;
}

export interface FrameExtractionResult {
  meta: ExtractedVideoInfo;
  frames: {
    timestampSec: number;
    canvas: HTMLCanvasElement;
  }[];
}

export interface FrameExtractionOptions {
  /** Optional clip start time in seconds (inclusive). */
  startSec?: number;
  /** Optional clip end time in seconds (inclusive). */
  endSec?: number;
}

export const MAX_ANALYSIS_EDGE = 960;
const THUMBNAIL_WIDTH = 320;
const MIN_CLIP_RANGE_SEC = 0.3;

export function normalizeClipRange(
  durationSec: number,
  options?: FrameExtractionOptions
): { startSec: number; endSec: number; rangeDurationSec: number } {
  const safeDuration = Math.max(0, durationSec);
  const rawStart =
    typeof options?.startSec === 'number' && Number.isFinite(options.startSec)
      ? options.startSec
      : 0;
  const rawEnd =
    typeof options?.endSec === 'number' && Number.isFinite(options.endSec)
      ? options.endSec
      : safeDuration;

  const startSec = Math.min(Math.max(0, rawStart), safeDuration);
  const endSec = Math.min(Math.max(startSec, rawEnd), safeDuration);
  return {
    startSec,
    endSec,
    rangeDurationSec: Math.max(0, endSec - startSec),
  };
}

export function computeSampleTimestamps(
  durationSec: number,
  frameCount: number,
  options?: FrameExtractionOptions
): number[] {
  const { startSec, endSec, rangeDurationSec } = normalizeClipRange(durationSec, options);
  const count = Math.max(1, Math.floor(frameCount));
  const edgeMargin = Math.min(0.15, rangeDurationSec * 0.05);
  const safeStart = Math.min(endSec, startSec + edgeMargin);
  const safeEnd = Math.max(safeStart, endSec - edgeMargin);

  const timestamps: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const ratio = count === 1 ? 0.5 : i / (count - 1);
    timestamps.push(safeStart + ratio * (safeEnd - safeStart));
  }
  return timestamps;
}

export async function loadVideoMetadata(file: File): Promise<ExtractedVideoInfo> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.src = objectUrl;

  try {
    await waitForEvent(video, 'loadedmetadata');
    const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 360;
    if (durationSec <= MIN_CLIP_RANGE_SEC) {
      throw new Error('影片長度過短，請選取至少 2 秒以上的滑行片段');
    }
    return { durationSec, width, height };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

function waitForEvent(target: EventTarget, eventName: string, timeoutMs = 8000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error(`等待影片事件 ${eventName} 超時，可能是影片編碼不相容（例如部分 HDR HEVC）`));
    }, timeoutMs);

    const onSuccess = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('無法解碼此影片檔案，請改選較短的 MP4 / MOV 片段'));
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      target.removeEventListener(eventName, onSuccess);
      target.removeEventListener('error', onError);
    };

    target.addEventListener(eventName, onSuccess, { once: true });
    target.addEventListener('error', onError, { once: true });
  });
}

export async function extractKeyframesFromVideo(
  file: File,
  frameCount = 8,
  onProgress?: (current: number, total: number) => void,
  options?: FrameExtractionOptions
): Promise<FrameExtractionResult> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = objectUrl;

  try {
    await waitForEvent(video, 'loadedmetadata');
    const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
    const rawWidth = video.videoWidth || 640;
    const rawHeight = video.videoHeight || 360;

    if (durationSec <= MIN_CLIP_RANGE_SEC) {
      throw new Error('影片長度過短，請選取至少 2 秒以上的滑行片段');
    }

    const { rangeDurationSec } = normalizeClipRange(durationSec, options);
    if (rangeDurationSec <= MIN_CLIP_RANGE_SEC) {
      throw new Error('裁切區間過短，請至少選取 0.5 秒以上的滑行片段');
    }

    const scale = Math.min(1, MAX_ANALYSIS_EDGE / Math.max(rawWidth, rawHeight));
    const width = Math.max(160, Math.round(rawWidth * scale));
    const height = Math.max(160, Math.round(rawHeight * scale));

    const timestamps = computeSampleTimestamps(durationSec, frameCount, options);
    const frames: { timestampSec: number; canvas: HTMLCanvasElement }[] = [];

    for (let i = 0; i < timestamps.length; i += 1) {
      const timestampSec = timestamps[i];
      video.currentTime = timestampSec;
      await waitForEvent(video, 'seeked');

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, width, height);
      }
      frames.push({ timestampSec, canvas });
      onProgress?.(i + 1, timestamps.length);

      // Yield briefly to keep mobile UI responsive during 960px canvas extraction
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }

    return {
      meta: {
        durationSec: rangeDurationSec,
        width: rawWidth,
        height: rawHeight,
      },
      frames,
    };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export function renderSkeletonThumbnail(
  sourceCanvas: HTMLCanvasElement,
  landmarks: PoseLandmark[] | null
): string {
  const thumb = document.createElement('canvas');
  const scale = Math.min(1, THUMBNAIL_WIDTH / sourceCanvas.width);
  thumb.width = Math.round(sourceCanvas.width * scale);
  thumb.height = Math.round(sourceCanvas.height * scale);

  const ctx = thumb.getContext('2d');
  if (!ctx) return '';

  ctx.drawImage(sourceCanvas, 0, 0, thumb.width, thumb.height);

  if (landmarks && landmarks.length >= 29) {
    // Draw connections
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#38BDF8';
    for (const [startIdx, endIdx] of SKELETON_CONNECTIONS) {
      const a = landmarks[startIdx];
      const b = landmarks[endIdx];
      if (!a || !b || a.visibility < 0.35 || b.visibility < 0.35) continue;
      ctx.beginPath();
      ctx.moveTo(a.x * thumb.width, a.y * thumb.height);
      ctx.lineTo(b.x * thumb.width, b.y * thumb.height);
      ctx.stroke();
    }

    // Draw joints
    for (const pt of landmarks) {
      if (pt.visibility < 0.35) continue;
      ctx.fillStyle = pt.visibility >= 0.6 ? '#F97316' : '#FACC15';
      ctx.beginPath();
      ctx.arc(pt.x * thumb.width, pt.y * thumb.height, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return thumb.toDataURL('image/jpeg', 0.72);
}
