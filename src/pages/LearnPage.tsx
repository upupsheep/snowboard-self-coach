import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  GraduationCap,
  Lock,
  Sparkles,
} from 'lucide-react';
import { DailyChallengeCard } from '../components/DailyChallengeCard';
import {
  getCourseCardById,
  SNOW_SENSEI_CARDS,
  SNOW_SENSEI_COURSE_META,
  SNOW_SENSEI_TOTAL_UNITS,
} from '../data/snowSenseiCourse';
import { LEARNING_STAGES } from '../data/stages';
import {
  getRiderRank,
  type ResolvedDailyChallenge,
} from '../lib/progression';
import type {
  CourseCard,
  CourseStudyProgress,
  ExperiencePreset,
  LearningStage,
  StageId,
  StageProgress,
} from '../types/domain';

type LearnViewMode = 'roadmap' | 'snowsensei';

interface LearnPageProps {
  progressList: StageProgress[];
  dailyChallenge: ResolvedDailyChallenge;
  onboardingCompleted: boolean;
  courseStudyProgress: CourseStudyProgress;
  onSelectPreset: (preset: ExperiencePreset) => void;
  onToggleDailyChallenge: () => void;
  onOpenStage: (stageId: StageId) => void;
  onOpenCourseCard: (cardId: string) => void;
  onOpenPhrasebook: () => void;
}

export function LearnPage({
  progressList,
  dailyChallenge,
  onboardingCompleted,
  courseStudyProgress,
  onSelectPreset,
  onToggleDailyChallenge,
  onOpenStage,
  onOpenCourseCard,
  onOpenPhrasebook,
}: LearnPageProps) {
  const [viewMode, setViewMode] = useState<LearnViewMode>('roadmap');
  const [chapterFilter, setChapterFilter] = useState<number | 'all'>('all');

  const refresherStages = LEARNING_STAGES.filter((s) => s.track === 'refresher');
  const progressionStages = LEARNING_STAGES.filter((s) => s.track === 'progression');

  const completedCount = progressList.filter((p) => p.status === 'completed').length;
  const riderRank = getRiderRank(completedCount);
  const progressPercent = Math.round((completedCount / LEARNING_STAGES.length) * 100);

  const completedUnitCount = courseStudyProgress.completedUnitKeys.length;
  const coursePercent = Math.round(
    (completedUnitCount / SNOW_SENSEI_TOTAL_UNITS) * 100
  );
  const lastOpenedCard = courseStudyProgress.lastOpenedCardId
    ? getCourseCardById(courseStudyProgress.lastOpenedCardId)
    : undefined;
  const filteredCourseCards =
    chapterFilter === 'all'
      ? SNOW_SENSEI_CARDS
      : SNOW_SENSEI_CARDS.filter((c) => c.chapterNo === chapterFilter);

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

  function renderCourseCard(card: CourseCard) {
    const doneInCard = card.units.filter((u) =>
      courseStudyProgress.completedUnitKeys.includes(u.key)
    ).length;
    const isAllDone = doneInCard === card.units.length && card.units.length > 0;

    return (
      <button
        key={card.id}
        id={`course-card-${card.order}`}
        type="button"
        onClick={() => onOpenCourseCard(card.id)}
        className="surface-card touch-cta flex w-full items-start gap-3.5 rounded-2xl p-4 text-left transition-colors hover:border-sky-400/60 active:scale-[0.99]"
      >
        <div
          className={`mt-0.5 flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-extrabold ${
            isAllDone
              ? 'bg-emerald-500/20 text-emerald-300'
              : card.planTier === 'carving_addon'
                ? 'bg-orange-500/20 text-orange-300'
                : 'bg-sky-500/20 text-[var(--accent-primary)]'
          }`}
        >
          {isAllDone ? (
            <CheckCircle2 className="h-6 w-6" />
          ) : (
            <>
              <span className="text-[10px] leading-none opacity-80">CH.{card.chapterNo}</span>
              <span className="mt-0.5 text-sm leading-none">#{card.order}</span>
            </>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-[var(--accent-primary)]">
              第 {card.chapterNo} 章 · {card.chapterTitle}
            </span>
            {card.planTier === 'carving_addon' && (
              <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold text-orange-300">
                Carving 進階
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold leading-snug text-[var(--text-primary)]">
            {card.title}
          </h3>
          <p className="line-clamp-1 text-xs text-orange-200/90">
            🎙️ {card.coachCue}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <span className={isAllDone ? 'text-emerald-300' : 'text-sky-300'}>
              單元進度 {doneInCard}/{card.units.length}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {card.totalMinutes} min
            </span>
            <span>· 含動作藍圖</span>
          </div>
        </div>

        <ChevronRight className="mt-2 h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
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
              {viewMode === 'roadmap' ? '單板學習地圖' : 'Snow Sensei 隨堂教室'}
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

        {/* Mode Switcher: 8-Stage Map vs Snow Sensei Course */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
          <button
            id="learn-mode-roadmap"
            type="button"
            onClick={() => setViewMode('roadmap')}
            className={`touch-btn rounded-xl px-2 text-xs font-extrabold transition-colors ${
              viewMode === 'roadmap'
                ? 'bg-[var(--accent-primary)] text-slate-950'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            🗺️ 學習地圖 (8 階段)
          </button>
          <button
            id="learn-mode-snowsensei"
            type="button"
            onClick={() => setViewMode('snowsensei')}
            className={`touch-btn flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-extrabold transition-colors ${
              viewMode === 'snowsensei'
                ? 'bg-[var(--accent-primary)] text-slate-950'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span>Snow Sensei (39單元)</span>
          </button>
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

      {viewMode === 'snowsensei' ? (
        <>
          {/* Classroom Overview Hero */}
          <section className="surface-card rounded-2xl border-sky-400/40 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-[var(--accent-primary)]">
                  {SNOW_SENSEI_COURSE_META.instructor} · {SNOW_SENSEI_COURSE_META.planLabel}
                </div>
                <h2 className="mt-0.5 text-base font-extrabold text-[var(--text-primary)]">
                  {SNOW_SENSEI_COURSE_META.title}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {SNOW_SENSEI_COURSE_META.tagline}
                </p>
              </div>
              <div className="shrink-0 rounded-xl bg-sky-500/15 px-2.5 py-1.5 text-right">
                <div className="text-base font-extrabold leading-none text-[var(--accent-primary)]">
                  {coursePercent}%
                </div>
                <div className="mt-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                  {completedUnitCount}/{SNOW_SENSEI_TOTAL_UNITS} 單元
                </div>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-elevated)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-[width] duration-300"
                style={{ width: `${Math.max(3, coursePercent)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenCourseCard(
                    lastOpenedCard?.id ?? SNOW_SENSEI_CARDS[0].id
                  )
                }
                className="touch-btn rounded-xl bg-[var(--accent-primary)] px-3 text-xs font-extrabold text-slate-950"
              >
                {lastOpenedCard
                  ? `▶ 續讀：第 ${lastOpenedCard.chapterNo} 章 #${lastOpenedCard.order}`
                  : '▶ 開始第 1 課'}
              </button>
              <a
                href={SNOW_SENSEI_COURSE_META.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-btn flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface-elevated)] px-3 text-xs font-bold text-[var(--text-primary)]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>原課程頁</span>
              </a>
            </div>
          </section>

          {/* Chapter Filter Chips */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: '全部 (10卡)' },
                { id: 1, label: 'Ch.1 行前' },
                { id: 2, label: 'Ch.2 初階' },
                { id: 3, label: 'Ch.3 高階' },
                { id: 4, label: 'Ch.4 風格' },
                { id: 5, label: 'Ch.5 體能' },
                { id: 6, label: 'Ch.6 Carving' },
              ] as const
            ).map((chip) => (
              <button
                key={String(chip.id)}
                type="button"
                onClick={() => setChapterFilter(chip.id)}
                className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                  chapterFilter === chip.id
                    ? 'bg-[var(--accent-primary)] text-slate-950'
                    : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Course Cards List */}
          <section className="space-y-2.5">
            {filteredCourseCards.map(renderCourseCard)}
          </section>
        </>
      ) : (
        <>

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
        </>
      )}
    </div>
  );
}
