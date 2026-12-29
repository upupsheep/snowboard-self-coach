import { useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin, Trash2 } from 'lucide-react';
import { MOOD_TAG_MAP, MOOD_TAG_OPTIONS } from '../data/moodTags';
import { getStageById } from '../data/stages';
import type { RideSessionLog } from '../types/domain';

interface PrePostCompareCardProps {
  log: RideSessionLog;
  onCompletePostSession: (
    log: RideSessionLog,
    post: NonNullable<RideSessionLog['postSession']>,
    moodTags?: string[]
  ) => void;
  onDelete: (id: string) => void;
}

export function PrePostCompareCard({
  log,
  onCompletePostSession,
  onDelete,
}: PrePostCompareCardProps) {
  const [editingPost, setEditingPost] = useState(false);
  const [achievedConfidence, setAchievedConfidence] = useState<1 | 2 | 3 | 4 | 5>(
    log.postSession?.achievedConfidence ??
      (Math.min(5, log.preSession.confidence + 1) as 1 | 2 | 3 | 4 | 5)
  );
  const [whatWorked, setWhatWorked] = useState(log.postSession?.whatWorked ?? '');
  const [nextFocus, setNextFocus] = useState(log.postSession?.nextFocus ?? '');
  const [draftMoodTags, setDraftMoodTags] = useState<string[]>(log.moodTags ?? []);

  const stage = getStageById(log.stageId);
  const delta = log.postSession
    ? log.postSession.achievedConfidence - log.preSession.confidence
    : null;

  function toggleDraftTag(tagId: string) {
    setDraftMoodTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }

  function handleSavePost(e: React.FormEvent) {
    e.preventDefault();
    onCompletePostSession(
      log,
      {
        achievedConfidence,
        whatWorked: whatWorked.trim() || '滑行節奏比上一趟更穩定',
        nextFocus: nextFocus.trim() || '持續保持前腳承重',
        completedAt: new Date().toISOString(),
      },
      draftMoodTags.length > 0 ? draftMoodTags : undefined
    );
    setEditingPost(false);
  }

  return (
    <article className="surface-card rounded-2xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{log.locationName}</span>
            <span className="text-[var(--text-secondary)]">· {log.date}</span>
          </div>
          <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">
            Stage {stage.order}：{stage.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onDelete(log.id)}
          aria-label="刪除此筆滑行紀錄"
          className="touch-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-rose-300"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Mood & Snow Condition Emoji Chips */}
      {log.moodTags && log.moodTags.length > 0 && !editingPost && (
        <div className="flex flex-wrap gap-1.5">
          {log.moodTags.map((tagId) => {
            const tag = MOOD_TAG_MAP[tagId];
            if (!tag) return null;
            return (
              <span
                key={tagId}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-200"
              >
                <span>{tag.emoji}</span>
                <span>{tag.label}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Pre vs Post Confidence Comparison */}
      <div className="surface-elevated flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs">
        <div>
          <span className="text-[var(--text-secondary)]">滑前自信</span>
          <div className="mt-0.5 text-base font-extrabold text-[var(--text-primary)]">
            {log.preSession.confidence} / 5
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-[var(--text-secondary)]" />
        <div>
          <span className="text-[var(--text-secondary)]">滑後體感</span>
          <div className="mt-0.5 text-base font-extrabold text-emerald-300">
            {log.postSession ? `${log.postSession.achievedConfidence} / 5` : '待填寫'}
          </div>
        </div>
        {delta !== null && (
          <span
            className={`rounded-lg px-2 py-1 text-xs font-bold ${
              delta > 0
                ? 'bg-emerald-500/20 text-emerald-300'
                : delta === 0
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-orange-500/20 text-orange-300'
            }`}
          >
            {delta > 0 ? `+${delta} 進步` : delta === 0 ? '持平' : `${delta} 調整`}
          </span>
        )}
      </div>

      <div className="space-y-1.5 text-xs leading-relaxed">
        <p className="text-[var(--text-secondary)]">
          <span className="font-bold text-[var(--text-primary)]">滑前目標：</span>
          {log.preSession.focusGoal}
        </p>
        {log.postSession && !editingPost && (
          <>
            <p className="text-emerald-200">
              <span className="font-bold">做對的事：</span>
              {log.postSession.whatWorked}
            </p>
            <p className="text-sky-200">
              <span className="font-bold">下趟提醒：</span>
              {log.postSession.nextFocus}
            </p>
          </>
        )}
      </div>

      {!log.postSession && !editingPost && (
        <button
          type="button"
          onClick={() => setEditingPost(true)}
          className="touch-btn flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-action)] px-4 text-xs font-bold text-slate-950"
        >
          <CheckCircle2 className="h-4 w-4" />
          滑完了！填寫滑行後自評對照
        </button>
      )}

      {editingPost && (
        <form onSubmit={handleSavePost} className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--text-secondary)]">
              滑行後實際體感自信（1–5）
            </label>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setAchievedConfidence(level)}
                  className={`touch-btn rounded-xl text-sm font-bold ${
                    achievedConfidence === level
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--text-secondary)]">
              這趟體感標籤（可多選）
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {MOOD_TAG_OPTIONS.map((tag) => {
                const active = draftMoodTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleDraftTag(tag.id)}
                    className={`touch-btn flex items-center justify-center gap-1 rounded-xl border px-1.5 text-[11px] font-bold ${
                      active
                        ? 'animate-check-pop border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span>{tag.emoji}</span>
                    <span className="truncate">{tag.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            value={whatWorked}
            onChange={(e) => setWhatWorked(e.target.value)}
            placeholder="這趟覺得最有效／開竅的動作是什麼？"
            className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
          />
          <input
            type="text"
            value={nextFocus}
            onChange={(e) => setNextFocus(e.target.value)}
            placeholder="下一趟想微調的一個小重點？"
            className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEditingPost(false)}
              className="touch-btn rounded-xl bg-[var(--bg-surface-elevated)] text-xs font-semibold text-[var(--text-secondary)]"
            >
              取消
            </button>
            <button
              type="submit"
              className="touch-btn rounded-xl bg-emerald-400 text-xs font-bold text-slate-950"
            >
              儲存前後對照
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
