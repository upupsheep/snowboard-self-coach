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

const MAX_ANALYSIS_EDGE = 640;
const THUMBNAIL_WIDTH = 320;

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
  onProgress?: (current: number, total: number) => void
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

    if (durationSec <= 0.3) {
      throw new Error('影片長度過短，請選取至少 2 秒以上的滑行片段');
    }

    const scale = Math.min(1, MAX_ANALYSIS_EDGE / Math.max(rawWidth, rawHeight));
    const width = Math.max(160, Math.round(rawWidth * scale));
    const height = Math.max(160, Math.round(rawHeight * scale));

    const frames: { timestampSec: number; canvas: HTMLCanvasElement }[] = [];
    const safeStart = Math.min(0.2, durationSec * 0.08);
    const safeEnd = Math.max(safeStart + 0.1, durationSec - Math.min(0.2, durationSec * 0.08));

    for (let i = 0; i < frameCount; i += 1) {
      const ratio = frameCount === 1 ? 0.5 : i / (frameCount - 1);
      const timestampSec = safeStart + ratio * (safeEnd - safeStart);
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
      onProgress?.(i + 1, frameCount);
    }

    return {
      meta: {
        durationSec,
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
