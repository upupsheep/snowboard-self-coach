import { useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  LockOpen,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeSearchUrl,
  buildYouTubeWatchUrl,
  extractYouTubeVideoId,
} from '../lib/youtube';
import type {
  LearningStage,
  SavedYouTubeVideo,
  StageId,
  StageProgress,
} from '../types/domain';

interface StageDetailModalProps {
  stage: LearningStage;
  progress: StageProgress;
  customVideos: SavedYouTubeVideo[];
  isOnline: boolean;
  onClose: () => void;
  onToggleCheckItem: (stageId: StageId, itemId: string) => void;
  onToggleFixedMistake: (stageId: StageId, mistakeId: string) => void;
  onSaveNote: (stageId: StageId, note: string) => void;
  onManualUnlock: (stageId: StageId) => void;
  onAddCustomVideo: (stageId: StageId, videoId: string, title: string, url: string) => void;
  onDeleteCustomVideo: (id: string) => void;
}

type DetailSection = 'guide' | 'videos' | 'check';

export function StageDetailModal({
  stage,
  progress,
  customVideos,
  isOnline,
  onClose,
  onToggleCheckItem,
  onToggleFixedMistake,
  onSaveNote,
  onManualUnlock,
  onAddCustomVideo,
  onDeleteCustomVideo,
}: StageDetailModalProps) {
  const [section, setSection] = useState<DetailSection>('guide');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState(progress.personalNote);
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoError, setVideoError] = useState<string | null>(null);

  const isLocked = progress.status === 'locked';

  function handleSaveNote() {
    onSaveNote(stage.id, noteDraft);
    setNoteSavedFeedback(true);
    window.setTimeout(() => setNoteSavedFeedback(false), 1800);
  }

  function handleAddVideo(e: React.FormEvent) {
    e.preventDefault();
    const parsedId = extractYouTubeVideoId(videoUrlInput);
    if (!parsedId) {
      setVideoError('請貼上有效的官方 YouTube 網址（例如 youtube.com/watch?v=... 或 youtu.be/...）');
      return;
    }
    const cleanTitle = videoTitleInput.trim() || `自訂教學影片 (${parsedId})`;
    onAddCustomVideo(stage.id, parsedId, cleanTitle, buildYouTubeWatchUrl(parsedId));
    setVideoUrlInput('');
    setVideoTitleInput('');
    setVideoError(null);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${stage.title} 教材詳情`}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)]"
    >
      {/* Top sticky header */}
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[var(--accent-primary)]">
            STAGE {stage.order} · {stage.track === 'refresher' ? '基礎回溫' : '進階突破'}
          </div>
          <h2 className="truncate text-base font-bold text-[var(--text-primary)]">
            {stage.title}
          </h2>
        </div>
        <button
          id="close-stage-modal"
          type="button"
          onClick={onClose}
          aria-label="關閉教材視窗"
          className="touch-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2">
        {(
          [
            { id: 'guide', label: '重點與練習' },
            { id: 'videos', label: `教學影片 (${stage.curatedVideos.length + customVideos.length})` },
            { id: 'check', label: '檢核與筆記' },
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

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-md space-y-5 pb-10">
          {isLocked && (
            <div className="rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4 space-y-3">
              <p className="text-sm font-semibold text-amber-100">
                此階段尚未解鎖。你可以先預覽教材，或若已有基礎可直接手動解鎖。
              </p>
              <button
                id="manual-unlock-stage-btn"
                type="button"
                onClick={() => onManualUnlock(stage.id)}
                className="touch-btn flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-sm font-bold text-slate-950"
              >
                <LockOpen className="h-4 w-4" />
                我已有基礎，手動解鎖此階段
              </button>
            </div>
          )}

          {section === 'guide' && (
            <>
              <section className="surface-card rounded-2xl p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  階段目標
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                  {stage.goal}
                </p>
              </section>

              <section className="surface-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  核心學習重點
                </h3>
                <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {stage.keyPoints.map((pt, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-[var(--accent-primary)]">
                        {i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  常見錯誤與修正秘訣
                </h3>
                {stage.mistakes.map((m) => {
                  const isFixed = (progress.fixedMistakeIds ?? []).includes(m.id);
                  return (
                    <div key={m.id} className="surface-card rounded-2xl p-4 space-y-2.5">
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
                        id={`fix-mistake-${m.id}`}
                        type="button"
                        onClick={() => onToggleFixedMistake(stage.id, m.id)}
                        className={`touch-btn flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                          isFixed
                            ? 'animate-check-pop border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {isFixed ? '🏅 已排雷！收進滑行日記徽章牆' : '✅ 我克服這個壞習慣了'}
                      </button>
                    </div>
                  );
                })}
              </section>

              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  實戰練習 Drill
                </h3>
                {stage.drills.map((d) => (
                  <div key={d.id} className="surface-card rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[var(--text-primary)]">
                        {d.title}
                      </h4>
                      <span className="shrink-0 rounded-lg bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                        {d.environment === 'indoor'
                          ? '室內雪場'
                          : d.environment === 'resort'
                            ? '戶外雪場'
                            : '室內／雪場皆適用'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{d.summary}</p>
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
            </>
          )}

          {section === 'videos' && (
            <>
              {!isOnline && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4 text-xs leading-relaxed text-amber-100">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>
                    離線模式中：已完整保留教材重點、Drill 與個人筆記，連網後即可於此嵌入播放官方 YouTube 教學影片。
                  </span>
                </div>
              )}

              {isOnline && activeVideoId && (
                <div className="space-y-2">
                  <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black">
                    <iframe
                      title="YouTube 教學影片播放器"
                      src={buildYouTubeEmbedUrl(activeVideoId)}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <a
                      href={buildYouTubeWatchUrl(activeVideoId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] underline"
                    >
                      在 YouTube 開啟
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveVideoId(null)}
                      className="text-[var(--text-secondary)] underline"
                    >
                      收起播放器
                    </button>
                  </div>
                </div>
              )}

              <section className="space-y-2.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  社群精選官方教學影片
                </h3>
                {stage.curatedVideos.map((v) => {
                  const isPlaying = activeVideoId === v.videoId;
                  return (
                    <div
                      key={v.id}
                      className="surface-card rounded-2xl p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-bold text-sky-300">
                              {v.channel}
                            </span>
                            <span className="rounded bg-slate-700/70 px-1.5 py-0.5 text-slate-200">
                              {v.focusTag}
                            </span>
                          </div>
                          <h4 className="mt-1.5 text-sm font-bold leading-snug text-[var(--text-primary)]">
                            {v.title}
                          </h4>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() => setActiveVideoId(v.videoId)}
                          className={`touch-btn flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold ${
                            !isOnline
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : isPlaying
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                : 'bg-[var(--accent-primary)] text-slate-950'
                          }`}
                        >
                          <Play className="h-4 w-4" />
                          {isPlaying ? '播放中' : '內嵌觀看'}
                        </button>
                        <a
                          href={buildYouTubeWatchUrl(v.videoId)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="touch-btn flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)]"
                        >
                          <ExternalLink className="h-4 w-4" />
                          開 YouTube
                        </a>
                      </div>
                    </div>
                  );
                })}
              </section>

              {/* User Custom YouTube Videos */}
              <section className="surface-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  我收藏的本階段影片
                </h3>
                {customVideos.length > 0 && (
                  <div className="space-y-2">
                    {customVideos.map((cv) => (
                      <div
                        key={cv.id}
                        className="surface-elevated flex items-center justify-between gap-2 rounded-xl p-2.5"
                      >
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() => setActiveVideoId(cv.videoId)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {cv.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--accent-primary)]">
                            YouTube ID: {cv.videoId}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomVideo(cv.id)}
                          aria-label="移除收藏影片"
                          className="touch-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddVideo} className="space-y-2.5">
                  <input
                    type="url"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="貼上官方 YouTube 網址 (watch?v= 或 youtu.be/)"
                    className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-slate-500"
                  />
                  <input
                    type="text"
                    value={videoTitleInput}
                    onChange={(e) => setVideoTitleInput(e.target.value)}
                    placeholder="自訂標題或重點備註（選填）"
                    className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-slate-500"
                  />
                  {videoError && (
                    <p className="text-xs font-semibold text-rose-300">{videoError}</p>
                  )}
                  <button
                    type="submit"
                    className="touch-btn flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface-elevated)] px-4 text-xs font-bold text-[var(--text-primary)] hover:bg-sky-500/20"
                  >
                    <Plus className="h-4 w-4" />
                    綁定影片至此階段
                  </button>
                </form>
              </section>

              {/* Official YouTube Search Links */}
              <section className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  更多官方 YouTube 搜尋
                </h3>
                {stage.officialSearchLinks.map((link) => (
                  <a
                    key={link.id}
                    href={buildYouTubeSearchUrl(link.query)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="touch-btn surface-card flex items-center justify-between gap-2 rounded-xl px-3.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <span className="flex items-center gap-2">
                      <Search className="h-4 w-4 text-[var(--accent-primary)]" />
                      {link.label}
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                  </a>
                ))}
              </section>
            </>
          )}

          {section === 'check' && (
            <>
              <section className="surface-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    階段自我檢核（全勾選自動通關）
                  </h3>
                  <span className="text-xs font-bold text-[var(--accent-primary)]">
                    {progress.checkedItemIds.length} / {stage.selfCheckItems.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {stage.selfCheckItems.map((item) => {
                    const checked = progress.checkedItemIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => onToggleCheckItem(stage.id, item.id)}
                        className={`touch-btn flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition-colors ${
                          isLocked
                            ? 'border-[var(--border-subtle)] opacity-50 cursor-not-allowed'
                            : checked
                              ? 'animate-check-pop border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                        ) : (
                          <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                        )}
                        <span className="leading-snug">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="surface-card rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  個人離線雪道筆記
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  記錄纜車上想複習的心得、固定器角度微調或今天突然開竅的感覺（自動離線存於本機）。
                </p>
                <textarea
                  rows={5}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="例如：後刃轉前刃時把左肩微微往山谷帶，果然順很多！"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="touch-btn w-full rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-bold text-slate-950"
                >
                  {noteSavedFeedback ? '已儲存至本機！' : '儲存個人筆記'}
                </button>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
