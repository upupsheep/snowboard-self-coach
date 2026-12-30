import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Play,
  Scissors,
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
  loadVideoMetadata,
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

  // Selected video & trim range state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDurationSec, setVideoDurationSec] = useState<number>(0);
  const [trimStartSec, setTrimStartSec] = useState<number>(0);
  const [trimEndSec, setTrimEndSec] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const providerRef = useRef<MediaPipePoseProvider | null>(null);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  function clearSelectedVideo() {
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    setSelectedFile(null);
    setVideoPreviewUrl(null);
    setVideoDurationSec(0);
    setTrimStartSec(0);
    setTrimEndSec(0);
  }

  function updateTrimStart(nextVal: number) {
    if (!Number.isFinite(nextVal)) return;
    const minGap = Math.min(0.5, videoDurationSec);
    const clamped = Math.min(Math.max(0, nextVal), Math.max(0, trimEndSec - minGap));
    const rounded = Math.round(clamped * 10) / 10;
    setTrimStartSec(rounded);
    if (previewVideoRef.current) {
      previewVideoRef.current.currentTime = rounded;
    }
  }

  function updateTrimEnd(nextVal: number) {
    if (!Number.isFinite(nextVal)) return;
    const minGap = Math.min(0.5, videoDurationSec);
    const clamped = Math.max(
      Math.min(videoDurationSec, trimStartSec + minGap),
      Math.min(videoDurationSec, nextVal)
    );
    const rounded = Math.round(clamped * 10) / 10;
    setTrimEndSec(rounded);
    if (previewVideoRef.current) {
      previewVideoRef.current.currentTime = rounded;
    }
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage('正在讀取影片長度與預覽...');

    try {
      const meta = await loadVideoMetadata(file);
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      const roundedDur = Math.round(meta.durationSec * 10) / 10;
      setSelectedFile(file);
      setVideoPreviewUrl(nextUrl);
      setVideoDurationSec(roundedDur);
      setTrimStartSec(0);
      setTrimEndSec(roundedDur);
      setStatusMessage(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '無法讀取此影片檔案，請改選較短的 MP4 / MOV 片段。';
      setErrorMessage(msg);
      setStatusMessage(null);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleStartAnalysis() {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    setErrorMessage(null);
    setStatusMessage(
      `正在從 ${trimStartSec.toFixed(1)}s–${trimEndSec.toFixed(1)}s 抽取 8 張關鍵影格...`
    );

    try {
      const extracted = await extractKeyframesFromVideo(
        selectedFile,
        8,
        (cur, total) => {
          setStatusMessage(`正在抽取關鍵影格 (${cur}/${total})...`);
        },
        { startSec: trimStartSec, endSec: trimEndSec }
      );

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

        // Release 960px working canvas promptly to avoid mobile memory pressure
        frame.canvas.width = 0;
        frame.canvas.height = 0;
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      }

      const evaluation = evaluateSnowboardPose(
        detections,
        extracted.meta.durationSec,
        stageId
      );

      if (evaluation.diagnostics) {
        console.info('[SnowboardPoseAnalysis]', selectedFile.name, evaluation.diagnostics);
      }

      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `analysis-${Date.now()}`;

      const isTrimmed =
        trimStartSec > 0.05 || Math.abs(trimEndSec - videoDurationSec) > 0.05;
      const displayFileName = isTrimmed
        ? `${selectedFile.name} (${trimStartSec.toFixed(1)}s–${trimEndSec.toFixed(1)}s)`
        : selectedFile.name;

      const record: MotionAnalysisRecord = {
        id,
        createdAt: new Date().toISOString(),
        stageId,
        videoMeta: {
          fileName: displayFileName,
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

        {!selectedFile ? (
          <button
            id="pick-video-btn"
            type="button"
            disabled={isAnalyzing}
            onClick={() => fileInputRef.current?.click()}
            className="touch-cta flex w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--accent-action)] px-4 text-sm font-extrabold text-slate-950 disabled:opacity-60"
          >
            <Upload className="h-5 w-5" />
            <span>選取雪道短影片</span>
          </button>
        ) : (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                <Scissors className="h-4 w-4 shrink-0" />
                <span className="truncate">{selectedFile.name}</span>
              </div>
              <button
                id="change-video-btn"
                type="button"
                disabled={isAnalyzing}
                onClick={() => fileInputRef.current?.click()}
                className="touch-btn shrink-0 rounded-lg bg-[var(--bg-surface-elevated)] px-3 text-xs font-bold text-[var(--text-primary)] disabled:opacity-50"
              >
                重選影片
              </button>
            </div>

            {videoPreviewUrl && (
              <video
                ref={previewVideoRef}
                src={videoPreviewUrl}
                controls
                muted
                playsInline
                className="max-h-48 w-full rounded-lg bg-black object-contain"
              />
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text-secondary)]">
                  裁切分析區間（避開遠景）
                </span>
                <span className="font-extrabold text-[var(--accent-primary)]">
                  {trimStartSec.toFixed(1)}s ～ {trimEndSec.toFixed(1)}s（共{' '}
                  {Math.max(0, trimEndSec - trimStartSec).toFixed(1)} 秒）
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="trim-start-input"
                    className="block text-[11px] font-bold text-[var(--text-secondary)]"
                  >
                    起點（秒）
                  </label>
                  <input
                    id="trim-start-input"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={Math.max(0, trimEndSec - 0.5)}
                    step={0.1}
                    disabled={isAnalyzing}
                    value={trimStartSec}
                    onChange={(e) => updateTrimStart(parseFloat(e.target.value))}
                    className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)]"
                  />
                  <input
                    id="trim-start-range"
                    aria-label="裁切起點秒數"
                    type="range"
                    min={0}
                    max={videoDurationSec}
                    step={0.1}
                    disabled={isAnalyzing}
                    value={trimStartSec}
                    onChange={(e) => updateTrimStart(parseFloat(e.target.value))}
                    className="h-9 w-full accent-[var(--accent-primary)]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="trim-end-input"
                    className="block text-[11px] font-bold text-[var(--text-secondary)]"
                  >
                    終點（秒）
                  </label>
                  <input
                    id="trim-end-input"
                    type="number"
                    inputMode="decimal"
                    min={Math.min(videoDurationSec, trimStartSec + 0.5)}
                    max={videoDurationSec}
                    step={0.1}
                    disabled={isAnalyzing}
                    value={trimEndSec}
                    onChange={(e) => updateTrimEnd(parseFloat(e.target.value))}
                    className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)]"
                  />
                  <input
                    id="trim-end-range"
                    aria-label="裁切終點秒數"
                    type="range"
                    min={0}
                    max={videoDurationSec}
                    step={0.1}
                    disabled={isAnalyzing}
                    value={trimEndSec}
                    onChange={(e) => updateTrimEnd(parseFloat(e.target.value))}
                    className="h-9 w-full accent-[var(--accent-action)]"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                id="start-analyze-btn"
                type="button"
                disabled={isAnalyzing}
                onClick={handleStartAnalysis}
                className="touch-cta flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-action)] px-4 text-sm font-extrabold text-slate-950 disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>分析中...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5" />
                    <span>開始分析此區間</span>
                  </>
                )}
              </button>
              <button
                id="clear-video-btn"
                type="button"
                disabled={isAnalyzing}
                onClick={clearSelectedVideo}
                className="touch-cta shrink-0 rounded-xl bg-[var(--bg-surface-elevated)] px-3.5 text-xs font-bold text-[var(--text-secondary)] disabled:opacity-50"
              >
                取消
              </button>
            </div>
          </div>
        )}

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
