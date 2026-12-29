import { Award, Sparkles } from 'lucide-react';
import type { RiderRank } from '../lib/progression';

export interface CelebrationPayload {
  completedStageTitle: string;
  unlockedStageTitle: string | null;
  rank: RiderRank;
  rankedUp: boolean;
}

interface CelebrationModalProps {
  payload: CelebrationPayload;
  onClose: () => void;
}

const SNOW_DOTS = [
  { left: '12%', size: 6, delay: '0s' },
  { left: '26%', size: 4, delay: '0.5s' },
  { left: '42%', size: 7, delay: '1.1s' },
  { left: '58%', size: 5, delay: '0.3s' },
  { left: '74%', size: 6, delay: '0.8s' },
  { left: '88%', size: 4, delay: '1.4s' },
];

export function CelebrationModal({ payload, onClose }: CelebrationModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="階段通關慶祝"
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 px-5 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-card animate-celebrate-in relative w-full max-w-sm overflow-hidden rounded-3xl p-6 text-center shadow-2xl"
      >
        {/* Subtle CSS snowfall particles (auto-disabled under prefers-reduced-motion) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {SNOW_DOTS.map((dot, idx) => (
            <span
              key={idx}
              className="snow-particle"
              style={{
                left: dot.left,
                width: `${dot.size}px`,
                height: `${dot.size}px`,
                animationDelay: dot.delay,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-3xl">
            <span role="img" aria-label={payload.rank.title}>
              {payload.rank.badgeEmoji}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-extrabold text-[var(--accent-primary)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{payload.rankedUp ? '段位晉級！' : '階段通關！'}</span>
            </div>
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
              完成「{payload.completedStageTitle}」
            </h2>
          </div>

          <div className="surface-elevated rounded-2xl p-3.5 space-y-1.5 text-left">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-action)]">
              <Award className="h-4 w-4 shrink-0" />
              <span>
                目前稱號：Lv.{payload.rank.level} {payload.rank.title}
              </span>
            </div>
            {payload.unlockedStageTitle ? (
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                已自動解鎖下一關：
                <span className="font-bold text-emerald-300">
                  {payload.unlockedStageTitle}
                </span>
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                持續在雪道上累積穩定度，往下一階段前進！
              </p>
            )}
          </div>

          <button
            id="close-celebration-btn"
            type="button"
            onClick={onClose}
            className="touch-cta w-full rounded-2xl bg-[var(--accent-primary)] px-4 text-sm font-extrabold text-slate-950"
          >
            太棒了，繼續下一趟！
          </button>
        </div>
      </div>
    </div>
  );
}
