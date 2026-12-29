import { CheckCircle2, ChevronRight, Lock, Sparkles } from 'lucide-react';
import { DailyChallengeCard } from '../components/DailyChallengeCard';
import { LEARNING_STAGES } from '../data/stages';
import {
  getRiderRank,
  type ResolvedDailyChallenge,
} from '../lib/progression';
import type {
  ExperiencePreset,
  LearningStage,
  StageId,
  StageProgress,
} from '../types/domain';

interface LearnPageProps {
  progressList: StageProgress[];
  dailyChallenge: ResolvedDailyChallenge;
  onboardingCompleted: boolean;
  onSelectPreset: (preset: ExperiencePreset) => void;
  onToggleDailyChallenge: () => void;
  onOpenStage: (stageId: StageId) => void;
  onOpenPhrasebook: () => void;
}

export function LearnPage({
  progressList,
  dailyChallenge,
  onboardingCompleted,
  onSelectPreset,
  onToggleDailyChallenge,
  onOpenStage,
  onOpenPhrasebook,
}: LearnPageProps) {
  const refresherStages = LEARNING_STAGES.filter((s) => s.track === 'refresher');
  const progressionStages = LEARNING_STAGES.filter((s) => s.track === 'progression');

  const completedCount = progressList.filter((p) => p.status === 'completed').length;
  const riderRank = getRiderRank(completedCount);
  const progressPercent = Math.round((completedCount / LEARNING_STAGES.length) * 100);

  function renderStageCard(stage: LearningStage) {
    const progress = progressList.find((p) => p.stageId === stage.id);
    const status = progress?.status ?? 'locked';
    const checkedCount = progress?.checkedItemIds.length ?? 0;
    const totalChecks = stage.selfCheckItems.length;
    const isLocked = status === 'locked';
    const isCompleted = status === 'completed';

    return (
      <button
        key={stage.id}
        id={`stage-card-${stage.order}`}
        type="button"
        onClick={() => onOpenStage(stage.id)}
        className={`surface-card touch-cta flex w-full items-center gap-3.5 rounded-2xl p-4 text-left transition-colors ${
          isLocked
            ? 'opacity-70 hover:opacity-90'
            : 'hover:border-sky-400/60 active:scale-[0.99]'
        }`}
      >
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
            isCompleted
              ? 'bg-emerald-500/20 text-emerald-300'
              : isLocked
                ? 'bg-slate-800 text-slate-400'
                : 'bg-sky-500/20 text-[var(--accent-primary)]'
          }`}
        >
          {isCompleted ? (
            <CheckCircle2 className="h-6 w-6" />
          ) : isLocked ? (
            <Lock className="h-5 w-5" />
          ) : (
            <span>{stage.order}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
              {stage.title}
            </h3>
          </div>
          <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
            {stage.subtitle}
          </p>
          <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold">
            {isCompleted ? (
              <span className="text-emerald-300">已完成自評</span>
            ) : isLocked ? (
              <span className="text-slate-400">點入可預覽或手動解鎖</span>
            ) : (
              <span className="text-sky-300">
                自評進度 {checkedCount}/{totalChecks} · {stage.curatedVideos.length} 支精選影片
              </span>
            )}
          </div>
        </div>

        <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
      </button>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header summary with Rider Rank & slim progress bar */}
      <header className="space-y-2.5">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wider text-[var(--accent-primary)]">
              SNOWBOARD SELF-COACH
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              單板學習地圖
            </h1>
          </div>
          <div
            id="rider-rank-badge"
            className="surface-card shrink-0 rounded-xl px-3 py-1.5 text-right"
          >
            <div className="text-[11px] font-bold text-[var(--accent-primary)]">
              {riderRank.badgeEmoji} Lv.{riderRank.level} {riderRank.title}
            </div>
            <div className="text-xs font-extrabold text-[var(--text-primary)]">
              通關 {completedCount} / {LEARNING_STAGES.length}
            </div>
          </div>
        </div>
        <div
          aria-label={`學習進度 ${progressPercent}%`}
          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-elevated)]"
        >
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300 ease-out"
            style={{ width: `${Math.max(4, progressPercent)}%` }}
          />
        </div>
        <button
          id="open-phrasebook-btn"
          type="button"
          onClick={onOpenPhrasebook}
          className="surface-card touch-btn flex w-full items-center justify-between gap-2 rounded-xl px-3.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-sky-400/60"
        >
          <span className="flex items-center gap-2">
            <span>🇯🇵</span>
            <span>日本雪場大字急救日語卡（離線可用）</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
        </button>
      </header>

      {/* First-time experience preset picker */}
      {!onboardingCompleted && (
        <section className="surface-card rounded-2xl border-sky-400/50 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--accent-primary)]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>選擇你目前的滑雪起點（之後隨時可在設定切換）</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            <button
              id="preset-refresher-btn"
              type="button"
              onClick={() => onSelectPreset('has_s_turn_refresher')}
              className="touch-cta rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-left text-slate-950"
            >
              <div className="text-sm font-extrabold">
                已有基礎（會落葉飄～S Turn），想回溫並進階
              </div>
              <div className="mt-0.5 text-xs font-medium opacity-90">
                直接開放 Stage 1–4 複習，並立即解鎖 Stage 5 控速與紅線適應
              </div>
            </button>
            <button
              id="preset-beginner-btn"
              type="button"
              onClick={() => onSelectPreset('beginner')}
              className="touch-btn rounded-xl bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-left text-[var(--text-primary)]"
            >
              <div className="text-sm font-bold">從零開始（Stage 1 逐關解鎖）</div>
              <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                從落葉飄穩紮穩打，一步步解鎖每一階段
              </div>
            </button>
          </div>
        </section>
      )}

      {/* Daily Drill Challenge */}
      <DailyChallengeCard
        challenge={dailyChallenge}
        onToggleComplete={onToggleDailyChallenge}
        onOpenStage={onOpenStage}
      />

      {/* Track A: Refresher Stages 1-4 */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
            基礎回溫區（Stage 1–4）
          </h2>
          <span className="text-xs text-[var(--text-secondary)]">
            喚醒前後刃與 S Turn
          </span>
        </div>
        <div className="space-y-2.5">
          {refresherStages.map(renderStageCard)}
        </div>
      </section>

      {/* Track B: Progression Stages 5-8 */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
            進階突破區（Stage 5–8）
          </h2>
          <span className="text-xs text-[var(--text-secondary)]">
            控速 → 引伸 → 刻滑 → 反腳
          </span>
        </div>
        <div className="space-y-2.5">
          {progressionStages.map(renderStageCard)}
        </div>
      </section>
    </div>
  );
}
