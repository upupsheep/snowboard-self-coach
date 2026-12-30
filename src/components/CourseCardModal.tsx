import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  GraduationCap,
  Square,
  X,
} from 'lucide-react';
import { getStageById } from '../data/stages';
import type {
  CourseCard,
  CourseStudyProgress,
  StageId,
} from '../types/domain';
import { CoursePoseDiagram } from './CoursePoseDiagram';

interface CourseCardModalProps {
  card: CourseCard;
  studyProgress: CourseStudyProgress;
  isOnline: boolean;
  onClose: () => void;
  onToggleUnitComplete: (unitKey: string) => void;
  onToggleFixedMistake: (mistakeId: string) => void;
  onSaveCardNote: (cardId: string, note: string) => void;
  onJumpToStage: (stageId: StageId) => void;
}

type ModalSection = 'lesson' | 'syllabus' | 'notes';

export function CourseCardModal({
  card,
  studyProgress,
  isOnline,
  onClose,
  onToggleUnitComplete,
  onToggleFixedMistake,
  onSaveCardNote,
  onJumpToStage,
}: CourseCardModalProps) {
  const [section, setSection] = useState<ModalSection>('lesson');
  const [expandedUnitKey, setExpandedUnitKey] = useState<string | null>(
    card.units[0]?.key ?? null
  );
  const [noteDraft, setNoteDraft] = useState(
    studyProgress.notesByCard[card.id] ?? ''
  );
  const [noteSaved, setNoteSaved] = useState(false);

  const completedInCard = card.units.filter((u) =>
    studyProgress.completedUnitKeys.includes(u.key)
  ).length;

  function handleSaveNote() {
    onSaveCardNote(card.id, noteDraft);
    setNoteSaved(true);
    window.setTimeout(() => setNoteSaved(false), 1800);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${card.title} 隨堂教材`}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)]"
    >
      {/* Top sticky classroom header */}
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span>
              第 {card.chapterNo} 章 · {card.chapterTitle}
            </span>
            {card.planTier === 'carving_addon' && (
              <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] text-orange-300">
                Carving 進階
              </span>
            )}
          </div>
          <h2 className="truncate text-base font-bold text-[var(--text-primary)]">
            {card.title}
          </h2>
        </div>
        <button
          id="close-course-modal"
          type="button"
          onClick={onClose}
          aria-label="關閉隨堂教材"
          className="touch-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2">
        {(
          [
            { id: 'lesson', label: '隨堂重點' },
            {
              id: 'syllabus',
              label: `單元課綱 (${completedInCard}/${card.units.length})`,
            },
            { id: 'notes', label: '隨堂筆記' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`touch-btn rounded-xl px-2 text-xs font-bold transition-colors ${
              section === tab.id
                ? 'bg-[var(--accent-primary)] text-slate-950'
                : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scrollable classroom body */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-md space-y-5 pb-10">
          {section === 'lesson' && (
            <>
              {/* Perry Coach Cue Banner */}
              <section className="rounded-2xl border border-orange-400/50 bg-orange-500/15 p-4 space-y-1.5">
                <div className="text-xs font-extrabold tracking-wide text-orange-300">
                  🎙️ Perry 叔叔隨堂口訣（纜車一秒複習）
                </div>
                <p className="text-sm font-extrabold leading-relaxed text-[var(--text-primary)]">
                  「{card.coachCue}」
                </p>
              </section>

              {/* Original SVG Key Pose Blueprint */}
              <CoursePoseDiagram
                diagramKey={card.diagramKey}
                caption={card.diagramCaption}
              />

              {/* Goal */}
              <section className="surface-card rounded-2xl p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  核心目標
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                  {card.goal}
                </p>
              </section>

              {/* Key Points */}
              <section className="surface-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  核心要領（{card.keyPoints.length} 點）
                </h3>
                <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {card.keyPoints.map((pt, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-[var(--accent-primary)]">
                        {i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Mistakes */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  常見錯誤與修正
                </h3>
                {card.mistakes.map((m) => {
                  const isFixed = studyProgress.fixedMistakeIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className="surface-card rounded-2xl p-4 space-y-2.5"
                    >
                      <p className="text-sm font-bold text-orange-300">
                        常見錯誤：{m.mistake}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        原因：{m.whyItHappens}
                      </p>
                      <p className="rounded-xl bg-emerald-500/15 p-2.5 text-xs font-semibold leading-relaxed text-emerald-200">
                        修正秘訣：{m.fixTip}
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleFixedMistake(m.id)}
                        className={`touch-btn flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                          isFixed
                            ? 'animate-check-pop border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isFixed
                          ? '🏅 已掌握修正！不再踩雷'
                          : '✅ 標記我已修正這個錯誤'}
                      </button>
                    </div>
                  );
                })}
              </section>

              {/* Drills */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  雪道／實戰 Drill
                </h3>
                {card.drills.map((d) => (
                  <div
                    key={d.id}
                    className="surface-card rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[var(--text-primary)]">
                        {d.title}
                      </h4>
                      <span className="shrink-0 rounded-lg bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                        {d.environment === 'indoor'
                          ? '陸地／室內'
                          : d.environment === 'resort'
                            ? '戶外雪場'
                            : '室內／雪場皆適用'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {d.summary}
                    </p>
                    <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[var(--text-primary)]">
                      {d.steps.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ol>
                    <p className="text-xs font-bold text-sky-300">
                      驗收目標：{d.targetReps}
                    </p>
                  </div>
                ))}
              </section>

              {/* Original course page link */}
              <section className="surface-card rounded-2xl p-4 space-y-2">
                <div className="text-xs font-bold text-[var(--text-secondary)]">
                  原課程頁面（學籽 Seeds）
                </div>
                <a
                  href={card.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--bg-surface-elevated)] px-4 text-xs font-bold text-[var(--accent-primary)] hover:border-sky-400/60"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" />
                  <span>
                    {isOnline
                      ? '前往學籽原課程頁觀看影片'
                      : '離線中（連網後可開啟學籽原課程頁）'}
                  </span>
                </a>
              </section>
            </>
          )}

          {section === 'syllabus' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>勾選已完成單元，同步記錄你的跟課進度</span>
                <span className="font-bold text-[var(--accent-primary)]">
                  共 {card.totalMinutes} 分鐘
                </span>
              </div>

              {card.units.map((unit) => {
                const isDone = studyProgress.completedUnitKeys.includes(
                  unit.key
                );
                const isExpanded = expandedUnitKey === unit.key;
                return (
                  <div
                    key={unit.key}
                    className={`surface-card rounded-2xl p-3.5 space-y-2.5 transition-colors ${
                      isDone ? 'border-emerald-400/50' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleUnitComplete(unit.key)}
                        aria-label={`標記單元 ${unit.unitNo} ${isDone ? '未完成' : '已完成'}`}
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--accent-primary)]"
                      >
                        {isDone ? (
                          <CheckSquare className="h-5 w-5 text-emerald-400" />
                        ) : (
                          <Square className="h-5 w-5 text-[var(--text-secondary)]" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] font-bold text-[var(--text-secondary)]">
                          <span>
                            Ch.{card.chapterNo}-{unit.unitNo}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {unit.duration}
                          </span>
                          {isDone && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                              已完成
                            </span>
                          )}
                        </div>
                        <h4 className="mt-0.5 text-sm font-bold leading-snug text-[var(--text-primary)]">
                          {unit.title}
                        </h4>
                      </div>

                      {unit.segments.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedUnitKey(isExpanded ? null : unit.key)
                          }
                          aria-label={isExpanded ? '收合小節時間軸' : '展開小節時間軸'}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      )}
                    </div>

                    {isExpanded && unit.segments.length > 0 && (
                      <ul className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5 pl-2">
                        {unit.segments.map((seg, idx) => (
                          <li
                            key={idx}
                            className="flex items-baseline gap-2.5 text-xs"
                          >
                            <span className="shrink-0 font-mono text-[11px] font-bold text-[var(--accent-primary)]">
                              {seg.time}
                            </span>
                            <span className="text-[var(--text-secondary)]">
                              {seg.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}

              <a
                href={card.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-extrabold text-slate-950"
              >
                <ExternalLink className="h-4 w-4" />
                <span>開啟學籽原課程頁對照時間軸看片</span>
              </a>
            </section>
          )}

          {section === 'notes' && (
            <>
              <section className="surface-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    我的隨堂筆記（100% 離線儲存）
                  </h3>
                </div>
                <textarea
                  rows={6}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="記下 Perry 叔叔這章讓你最有感的體感提示、固定器角度，或下趟纜車要練的重點..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-slate-500 focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="touch-cta w-full rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-extrabold text-slate-950"
                >
                  {noteSaved ? '✅ 已儲存隨堂筆記' : '儲存隨堂筆記'}
                </button>
              </section>

              {card.relatedStageIds.length > 0 && (
                <section className="surface-card rounded-2xl p-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    對應 App 實戰檢核階段
                  </h3>
                  <div className="space-y-2">
                    {card.relatedStageIds.map((stageId) => {
                      const stage = getStageById(stageId);
                      return (
                        <button
                          key={stageId}
                          type="button"
                          onClick={() => onJumpToStage(stageId)}
                          className="touch-btn flex w-full items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface-elevated)] px-3.5 text-left text-xs font-bold text-[var(--text-primary)]"
                        >
                          <span>
                            Stage {stage.order} · {stage.title}
                          </span>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
