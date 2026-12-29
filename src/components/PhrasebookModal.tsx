import { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import {
  PHRASE_CATEGORY_LABELS,
  RESORT_PHRASES,
  type PhraseCategory,
  type ResortPhrase,
} from '../data/resortPhrases';

interface PhrasebookModalProps {
  onClose: () => void;
}

const CATEGORIES: ('all' | PhraseCategory)[] = ['all', 'gear', 'lift', 'safety'];

export function PhrasebookModal({ onClose }: PhrasebookModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | PhraseCategory>('all');
  const [signboardPhrase, setSignboardPhrase] = useState<ResortPhrase | null>(null);

  const visiblePhrases =
    selectedCategory === 'all'
      ? RESORT_PHRASES
      : RESORT_PHRASES.filter((p) => p.category === selectedCategory);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="日本雪場大字急救日語卡"
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)]"
    >
      {/* Top header */}
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[var(--accent-primary)]">
            OFFLINE JP PHRASEBOOK
          </div>
          <h2 className="truncate text-base font-extrabold text-[var(--text-primary)]">
            🇯🇵 日本雪場大字急救日語卡
          </h2>
        </div>
        <button
          id="close-phrasebook-modal"
          type="button"
          onClick={onClose}
          aria-label="關閉日語卡"
          className="touch-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Category filter */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
        <div className="mx-auto flex max-w-md gap-1.5 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`touch-btn shrink-0 rounded-xl px-3 text-xs font-bold transition-colors ${
                selectedCategory === cat
                  ? 'bg-[var(--accent-primary)] text-slate-950'
                  : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {PHRASE_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Phrases list */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-md space-y-3 pb-10">
          <p className="text-xs text-[var(--text-secondary)]">
            100% 離線可用。點任一張卡片即可切換為「全螢幕大字看板」，直接秀給日本店員或纜車人員看。
          </p>

          {visiblePhrases.map((phrase) => (
            <button
              key={phrase.id}
              id={`phrase-card-${phrase.id}`}
              type="button"
              onClick={() => setSignboardPhrase(phrase)}
              className="surface-card touch-cta block w-full rounded-2xl p-4 text-left transition-colors hover:border-sky-400/60 active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {phrase.zh}
                </p>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-1 text-[11px] font-bold text-[var(--accent-primary)]">
                  <Maximize2 className="h-3 w-3" />
                  大字
                </span>
              </div>
              <p className="mt-2 text-base font-extrabold leading-relaxed text-amber-200">
                {phrase.jp}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {phrase.romaji}
              </p>
              {phrase.note && (
                <p className="mt-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200">
                  {phrase.note}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Full-Screen High-Contrast Big-Text Signboard */}
      {signboardPhrase && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="全螢幕大字日語看板"
          onClick={() => setSignboardPhrase(null)}
          className="fixed inset-0 z-[65] flex flex-col justify-between bg-black p-6 text-white"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-lg border border-white/40 px-2.5 py-1 text-xs font-bold text-amber-300">
              給日本人看的大字模式
            </span>
            <button
              id="close-signboard-btn"
              type="button"
              onClick={() => setSignboardPhrase(null)}
              aria-label="關閉大字看板"
              className="touch-btn flex h-12 w-12 items-center justify-center rounded-xl border border-white/40 bg-white/10 text-white"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto my-auto max-w-md space-y-6 text-center"
          >
            <p className="text-3xl font-extrabold leading-snug tracking-wide text-white sm:text-4xl">
              {signboardPhrase.jp}
            </p>
            <div className="space-y-2 border-t border-white/25 pt-4">
              <p className="text-sm font-semibold text-amber-300">
                {signboardPhrase.romaji}
              </p>
              <p className="text-sm text-slate-300">{signboardPhrase.zh}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSignboardPhrase(null)}
            className="touch-cta mx-auto w-full max-w-md rounded-2xl bg-white px-4 text-sm font-extrabold text-black"
          >
            返回日語清單
          </button>
        </div>
      )}
    </div>
  );
}
