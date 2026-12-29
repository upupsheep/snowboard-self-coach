import { CheckCircle2, Flame, ChevronRight } from 'lucide-react';
import type { ResolvedDailyChallenge } from '../lib/progression';
import type { StageId } from '../types/domain';

interface DailyChallengeCardProps {
  challenge: ResolvedDailyChallenge;
  onToggleComplete: () => void;
  onOpenStage: (stageId: StageId) => void;
}

export function DailyChallengeCard({
  challenge,
  onToggleComplete,
  onOpenStage,
}: DailyChallengeCardProps) {
  const { state, stageTitle, drill } = challenge;

  return (
    <section
      aria-label="今日一招挑戰"
      className="surface-card rounded-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--accent-action)]">
            <Flame className="h-4 w-4 shrink-0" />
            <span>今日一招挑戰</span>
          </div>
          <h2 className="mt-1 text-base font-bold text-[var(--text-primary)]">
            {drill.title}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            所屬階段：{stageTitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenStage(state.stageId)}
          className="touch-btn flex shrink-0 items-center gap-0.5 rounded-xl px-2.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-sky-500/10"
        >
          看教材
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
        {drill.summary}
      </p>
      <p className="mt-1.5 text-xs font-medium text-sky-300">
        目標：{drill.targetReps}
      </p>

      <button
        id="daily-challenge-toggle"
        key={state.completed ? 'completed' : 'pending'}
        type="button"
        onClick={onToggleComplete}
        className={`touch-btn mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors ${
          state.completed
            ? 'animate-check-pop bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
            : 'bg-[var(--accent-action)] text-slate-950 hover:brightness-110'
        }`}
      >
        <CheckCircle2 className="h-5 w-5" />
        {state.completed ? '今日挑戰已完成（點此取消）' : '完成今日一招打卡'}
      </button>
    </section>
  );
}
