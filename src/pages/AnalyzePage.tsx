import { useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
  Video,
} from 'lucide-react';
import { AnalysisResultCard } from '../components/AnalysisResultCard';
import { LEARNING_STAGES } from '../data/stages';
import {
  computeFrameStats,
  evaluateSnowboardPose,
} from '../lib/analysis/evaluator';
import {
  extractKeyframesFromVideo,
  renderSkeletonThumbnail,
} from '../lib/analysis/frameExtractor';
import { MediaPipePoseProvider } from '../lib/analysis/mediapipeProvider';
import {
  POSE_IDX,
  type FramePoseDetection,
  type PoseLandmark,
} from '../lib/analysis/poseProvider';
import type {
  MotionAnalysisRecord,
  PoseKeyframeSnapshot,
  StageId,
} from '../types/domain';

interface AnalyzePageProps {
  defaultStageId: StageId;
  records: MotionAnalysisRecord[];
  onSaveRecord: (record: MotionAnalysisRecord) => void;
  onDeleteRecord: (id: string) => void;
}

function buildSyntheticLandmarks(options: {
  visibility: number;
  heightScale: number;
  kneeBendOffset: number;
  hipDrop: number;
}): PoseLandmark[] {
  const pts: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: options.visibility,
  }));

  const topY = 0.2 + options.hipDrop;
  const h = options.heightScale;
  pts[POSE_IDX.NOSE] = { x: 0.5, y: topY, z: 0, visibility: options.visibility };
  pts[POSE_IDX.LEFT_SHOULDER] = { x: 0.44, y: topY + h * 0.18, z: 0, visibility: options.visibility };
  pts[POSE_IDX.RIGHT_SHOULDER] = { x: 0.56, y: topY + h * 0.18, z: 0, visibility: options.visibility };
  pts[POSE_IDX.LEFT_HIP] = { x: 0.46, y: topY + h * 0.48, z: 0, visibility: options.visibility };
  pts[POSE_IDX.RIGHT_HIP] = { x: 0.54, y: topY + h * 0.48, z: 0, visibility: options.visibility };
  pts[POSE_IDX.LEFT_KNEE] = {
    x: 0.45 + options.kneeBendOffset,
    y: topY + h * 0.74,
    z: 0,
    visibility: options.visibility,
  };
  pts[POSE_IDX.RIGHT_KNEE] = {
    x: 0.55 + options.kneeBendOffset,
    y: topY + h * 0.74,
    z: 0,
    visibility: options.visibility,
  };
  pts[POSE_IDX.LEFT_ANKLE] = { x: 0.45, y: topY + h, z: 0, visibility: options.visibility };
  pts[POSE_IDX.RIGHT_ANKLE] = { x: 0.55, y: topY + h, z: 0, visibility: options.visibility };
  return pts;
}

export function AnalyzePage({
  defaultStageId,
  records,
  onSaveRecord,
  onDeleteRecord,
}: AnalyzePageProps) {
  const [stageId, setStageId] = useState<StageId>(defaultStageId);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const providerRef = useRef<MediaPipePoseProvider | null>(null);

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setErrorMessage(null);
    setStatusMessage('正在讀取影片並抽取 8 張關鍵影格...');

    try {
      const extracted = await extractKeyframesFromVideo(file, 8, (cur, total) => {
        setStatusMessage(`正在抽取關鍵影格 (${cur}/${total})...`);
      });

      if (!providerRef.current) {
        providerRef.current = new MediaPipePoseProvider();
      }
      await providerRef.current.init((msg) => setStatusMessage(msg));

      const detections: FramePoseDetection[] = [];
      const keyframes: PoseKeyframeSnapshot[] = [];

      for (let i = 0; i < extracted.frames.length; i += 1) {
        const frame = extracted.frames[i];
        setStatusMessage(`正在偵測骨架姿態 (${i + 1}/${extracted.frames.length})...`);
        const detection = await providerRef.current.detectImage(frame.canvas);
        const landmarks = detection?.landmarks ?? null;
        const worldLandmarks = detection?.worldLandmarks ?? null;
        const stats = computeFrameStats(landmarks);

        detections.push({
          timestampSec: frame.timestampSec,
          landmarks,
          worldLandmarks,
        });

        keyframes.push({
          timestampSec: frame.timestampSec,
          thumbnailDataUrl: renderSkeletonThumbnail(frame.canvas, landmarks),
          avgConfidence: stats.avgConfidence,
          personHeightRatio: stats.personHeightRatio,
        });
      }

      const evaluation = evaluateSnowboardPose(
        detections,
        extracted.meta.durationSec,
        stageId
      );

      if (evaluation.diagnostics) {
        console.info('[SnowboardPoseAnalysis]', file.name, evaluation.diagnostics);
      }

      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `analysis-${Date.now()}`;

      const record: MotionAnalysisRecord = {
        id,
        createdAt: new Date().toISOString(),
        stageId,
        videoMeta: {
          fileName: file.name,
          durationSec: extracted.meta.durationSec,
          width: extracted.meta.width,
          height: extracted.meta.height,
        },
        qualityReport: evaluation.qualityReport,
        checks: evaluation.checks,
        keyframes,
        providerName: providerRef.current.name,
      };

      onSaveRecord(record);
      setStatusMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '影片分析失敗，請確認網路可首次載入姿態模型或改選 MP4 短片。';
      setErrorMessage(msg);
      setStatusMessage(null);
    } finally {
      setIsAnalyzing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function runSampleSimulation(mode: 'reliable' | 'low_confidence') {
    const detections: FramePoseDetection[] = Array.from({ length: 8 }, (_, idx) => {
      if (mode === 'low_confidence') {
        return {
          timestampSec: 1 + idx * 1.1,
          landmarks:
            idx % 2 === 0
              ? buildSyntheticLandmarks({
                  visibility: 0.38,
                  heightScale: 0.14,
                  kneeBendOffset: 0.02,
                  hipDrop: 0,
                })
              : null,
        };
      }

      return {
        timestampSec: 0.8 + idx * 1.2,
        landmarks: buildSyntheticLandmarks({
          visibility: 0.86,
          heightScale: 0.52,
          kneeBendOffset: 0.08,
          hipDrop: idx % 2 === 0 ? 0.01 : 0.08,
        }),
      };
    });

    const evaluation = evaluateSnowboardPose(detections, 9.5, stageId);
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `sim-${Date.now()}`;

    const keyframes: PoseKeyframeSnapshot[] = detections.map((d) => {
      const stats = computeFrameStats(d.landmarks);
      return {
        timestampSec: d.timestampSec,
        thumbnailDataUrl: '',
        avgConfidence: stats.avgConfidence,
        personHeightRatio: stats.personHeightRatio,
      };
    });

    onSaveRecord({
      id,
      createdAt: new Date().toISOString(),
      stageId,
      videoMeta: {
        fileName:
          mode === 'low_confidence'
            ? '範例測試：逆光遠景低信心度片段.mp4'
            : '範例測試：側前方 45° 穩定滑行片段.mp4',
        durationSec: 9.5,
        width: 1280,
        height: 720,
      },
      qualityReport: evaluation.qualityReport,
      checks: evaluation.checks,
      keyframes,
      providerName: 'simulation-demo',
    });
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold tracking-wider text-[var(--accent-primary)]">
          BROWSER POSE ANALYSIS
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          AI 動作分析
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          選取 5–15 秒雪道短片，純瀏覽器端抽 8 張關鍵影格偵測骨架，產出 3 點可執行檢核。
        </p>
      </header>

      {/* Upload & Stage Selector Card */}
      <section className="surface-card rounded-2xl p-4 space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="analyze-stage-select"
            className="block text-xs font-bold text-[var(--text-secondary)]"
          >
            選擇要對應檢核的學習階段
          </label>
          <select
            id="analyze-stage-select"
            value={stageId}
            onChange={(e) => setStageId(e.target.value as StageId)}
            className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm font-semibold text-[var(--text-primary)]"
          >
            {LEARNING_STAGES.map((stage) => (
              <option key={stage.id} value={stage.id}>
                Stage {stage.order}：{stage.title}
              </option>
            ))}
          </select>
        </div>

        <input
          ref={fileInputRef}
          id="video-upload-input"
          type="file"
          accept="video/*"
          onChange={handleFileSelected}
          className="hidden"
        />

        <button
          id="pick-video-btn"
          type="button"
          disabled={isAnalyzing}
          onClick={() => fileInputRef.current?.click()}
          className="touch-cta flex w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--accent-action)] px-4 text-sm font-extrabold text-slate-950 disabled:opacity-60"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>分析中...</span>
            </>
          ) : (
            <>
              <Upload className="h-5 w-5" />
              <span>選取雪道短影片開始分析</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2 text-xs text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>影片僅在你的手機瀏覽器端處理，不上傳伺服器、也不佔用永久容量。</span>
        </div>

        {statusMessage && (
          <div className="rounded-xl bg-sky-500/15 px-3 py-2.5 text-xs font-semibold text-sky-200">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-400/50 bg-rose-500/15 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Quick simulation buttons to preview reliable vs low-confidence UI */}
        <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            手邊暫無雪道影片？點此體驗分析檢核卡與低信心度警示：
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              id="sim-reliable-btn"
              type="button"
              onClick={() => runSampleSimulation('reliable')}
              className="touch-btn rounded-xl bg-[var(--bg-surface-elevated)] px-2.5 text-xs font-bold text-sky-300"
            >
              模擬：正常 3 點檢核
            </button>
            <button
              id="sim-low-conf-btn"
              type="button"
              onClick={() => runSampleSimulation('low_confidence')}
              className="touch-btn rounded-xl bg-[var(--bg-surface-elevated)] px-2.5 text-xs font-bold text-amber-300"
            >
              模擬：低信心重拍警示
            </button>
          </div>
        </div>
      </section>

      {/* Analysis History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
            最近分析紀錄（{records.length}）
          </h2>
        </div>

        {records.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center rounded-2xl px-6 py-10 text-center">
            <Video className="h-10 w-10 text-slate-500" />
            <p className="mt-3 text-sm font-bold text-[var(--text-primary)]">
              還沒有動作分析紀錄
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              下次請雪友在側前方 45° 拍一段 5–15 秒短片，或點上方模擬按鈕搶先看檢核報告格式。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {records.map((rec) => (
              <AnalysisResultCard
                key={rec.id}
                record={rec}
                onDelete={onDeleteRecord}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
