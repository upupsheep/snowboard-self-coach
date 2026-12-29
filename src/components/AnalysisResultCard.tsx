import { AlertTriangle, CheckCircle2, HelpCircle, Info, Trash2, Wrench } from 'lucide-react';
import { getStageById } from '../data/stages';
import { ANALYSIS_DISCLAIMER } from '../lib/analysis/evaluator';
import type { CheckStatus, MotionAnalysisRecord } from '../types/domain';

interface AnalysisResultCardProps {
  record: MotionAnalysisRecord;
  onDelete?: (id: string) => void;
}

function StatusBadge({ status }: { status: CheckStatus }) {
  if (status === 'good') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        觀察良好
      </span>
    );
  }
  if (status === 'adjust') {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-orange-500/20 px-2 py-0.5 text-xs font-bold text-orange-300">
        <Wrench className="h-3.5 w-3.5" />
        建議微調
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-200">
      <HelpCircle className="h-3.5 w-3.5" />
      無法明確判讀
    </span>
  );
}

export function AnalysisResultCard({ record, onDelete }: AnalysisResultCardProps) {
  const stage = getStageById(record.stageId);
  const { qualityReport } = record;

  return (
    <article className="surface-card rounded-2xl p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[var(--accent-primary)]">
            {stage.order}. {stage.title}
          </div>
          <h3 className="mt-0.5 truncate text-sm font-bold text-[var(--text-primary)]">
            {record.videoMeta.fileName}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            片段 {record.videoMeta.durationSec.toFixed(1)} 秒 · 有效影格{' '}
            {Math.round(qualityReport.validFrameRatio * 100)}% · 信心度{' '}
            {qualityReport.avgConfidence.toFixed(2)}
          </p>
        </div>
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(record.id)}
            aria-label="刪除此分析紀錄"
            className="touch-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-rose-500/15 hover:text-rose-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* QualityGate Low-Confidence Warning & Reshoot Guide */}
      {!qualityReport.isReliable && (
        <div
          role="alert"
          className="rounded-xl border border-amber-400/60 bg-amber-500/15 p-3.5 space-y-2.5"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-300" />
            <span>偵測信心度不足，建議重拍以獲得可靠建議</span>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-amber-100">
            {qualityReport.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
          <div className="border-t border-amber-400/30 pt-2">
            <p className="text-xs font-bold text-amber-200">重拍引導：</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-xs leading-relaxed text-amber-100/90">
              {qualityReport.reshootTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Non-fatal warnings (e.g. duration > 30s even if pose is reliable) */}
      {qualityReport.isReliable && qualityReport.warnings.length > 0 && (
        <div className="rounded-xl border border-sky-400/40 bg-sky-500/10 p-3 text-xs text-sky-200">
          {qualityReport.warnings.map((w, idx) => (
            <p key={idx}>• {w}</p>
          ))}
        </div>
      )}

      {/* 3-Point Actionable Checklist */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          3 點可執行檢核卡
        </h4>
        {record.checks.map((item) => (
          <div
            key={item.id}
            className="surface-elevated rounded-xl p-3 space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--text-primary)]">
                {item.title}
              </span>
              <StatusBadge status={item.status} />
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {item.observation}
            </p>
            <p className="text-xs font-semibold leading-relaxed text-sky-300">
              下趟執行：{item.actionCue}
            </p>
          </div>
        ))}
      </div>

      {/* Keyframe Thumbnails with Skeleton Overlay */}
      {record.keyframes.length > 0 && (
        <div className="space-y-1.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            關鍵影格骨架抽樣（共 {record.keyframes.length} 幀）
          </h4>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {record.keyframes.map((kf, idx) => (
              <div
                key={idx}
                className="w-28 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-black"
              >
                {kf.thumbnailDataUrl ? (
                  <img
                    src={kf.thumbnailDataUrl}
                    alt={`第 ${idx + 1} 關鍵影格`}
                    className="h-20 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-20 items-center justify-center text-[11px] text-slate-400">
                    模擬影格 #{idx + 1}
                  </div>
                )}
                <div className="flex items-center justify-between px-1.5 py-1 text-[10px] text-slate-300">
                  <span>{kf.timestampSec.toFixed(1)}s</span>
                  <span>信心 {kf.avgConfidence.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mandatory Disclaimer */}
      <div className="flex items-start gap-2 rounded-xl bg-slate-900/70 p-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>{ANALYSIS_DISCLAIMER}</span>
      </div>
    </article>
  );
}
