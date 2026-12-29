import { useState } from 'react';
import { MOOD_TAG_OPTIONS } from '../data/moodTags';
import { LEARNING_STAGES } from '../data/stages';
import { getTodayDateString } from '../lib/progression';
import type {
  RideSessionLog,
  RidingLocationType,
  StageId,
} from '../types/domain';

interface RideLogFormProps {
  defaultStageId: StageId;
  onSubmit: (log: RideSessionLog) => void;
  onCancel: () => void;
}

const LOCATION_PRESETS: {
  type: RidingLocationType;
  label: string;
  defaultName: string;
}[] = [
  { type: 'tw_indoor', label: '台灣室內雪場', defaultName: '台灣室內滑雪場 / 滑雪機' },
  { type: 'jp_resort', label: '日本雪場', defaultName: '志賀高原' },
  { type: 'other_resort', label: '其他雪場', defaultName: '海外雪場' },
];

export function RideLogForm({ defaultStageId, onSubmit, onCancel }: RideLogFormProps) {
  const [date, setDate] = useState(getTodayDateString());
  const [locationType, setLocationType] = useState<RidingLocationType>('jp_resort');
  const [locationName, setLocationName] = useState('志賀高原');
  const [stageId, setStageId] = useState<StageId>(defaultStageId);
  const [focusGoal, setFocusGoal] = useState('');
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [selectedMoodTags, setSelectedMoodTags] = useState<string[]>([]);

  function handleSelectPreset(type: RidingLocationType, name: string) {
    setLocationType(type);
    setLocationName(name);
  }

  function toggleMoodTag(tagId: string) {
    setSelectedMoodTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `log-${Date.now()}`;

    onSubmit({
      id,
      date,
      locationType,
      locationName: locationName.trim() || '未命名雪場',
      stageId,
      dailyDrillCompleted: false,
      moodTags: selectedMoodTags.length > 0 ? selectedMoodTags : undefined,
      preSession: {
        focusGoal: focusGoal.trim() || '專注前腳承重與順暢關彎控速',
        confidence,
      },
      createdAt: now,
      updatedAt: now,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="surface-card rounded-2xl p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-[var(--text-primary)]">
          新增滑行打卡（滑行前自評）
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold text-[var(--text-secondary)] underline"
        >
          取消
        </button>
      </div>

      {/* Location presets */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-[var(--text-secondary)]">
          雪場類型
        </label>
        <div className="grid grid-cols-3 gap-2">
          {LOCATION_PRESETS.map((preset) => (
            <button
              key={preset.type}
              type="button"
              onClick={() => handleSelectPreset(preset.type, preset.defaultName)}
              className={`touch-btn rounded-xl px-2 text-xs font-bold transition-colors ${
                locationType === preset.type
                  ? 'bg-[var(--accent-primary)] text-slate-950'
                  : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={locationName}
          onChange={(e) => setLocationName(e.target.value)}
          placeholder="雪場名稱（例如：志賀高原 燒額山、小叮噹）"
          className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="log-date"
            className="block text-xs font-bold text-[var(--text-secondary)]"
          >
            日期
          </label>
          <input
            id="log-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="log-stage"
            className="block text-xs font-bold text-[var(--text-secondary)]"
          >
            主練階段
          </label>
          <select
            id="log-stage"
            value={stageId}
            onChange={(e) => setStageId(e.target.value as StageId)}
            className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
          >
            {LEARNING_STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.order}. {s.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="log-focus-goal"
          className="block text-xs font-bold text-[var(--text-secondary)]"
        >
          這趟滑行前，最想專注的 1 件事
        </label>
        <input
          id="log-focus-goal"
          type="text"
          value={focusGoal}
          onChange={(e) => setFocusGoal(e.target.value)}
          placeholder="例如：Toe 轉 Heel 時視線提早看山谷、不要後仰"
          className="touch-btn w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-bold text-[var(--text-secondary)]">
          滑行前自信度（1 = 緊張，5 = 很有把握）
        </label>
        <div className="grid grid-cols-5 gap-2">
          {([1, 2, 3, 4, 5] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setConfidence(level)}
              className={`touch-btn rounded-xl text-sm font-bold ${
                confidence === level
                  ? 'bg-[var(--accent-action)] text-slate-950'
                  : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-bold text-[var(--text-secondary)]">
          雪況／體感快捷標籤（選填，冷天免打字）
        </label>
        <div className="grid grid-cols-3 gap-2">
          {MOOD_TAG_OPTIONS.map((tag) => {
            const active = selectedMoodTags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleMoodTag(tag.id)}
                className={`touch-btn flex items-center justify-center gap-1 rounded-xl border px-2 text-xs font-bold transition-colors ${
                  active
                    ? 'animate-check-pop border-sky-400 bg-sky-500/20 text-sky-200'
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

      <button
        id="submit-ride-log-btn"
        type="submit"
        className="touch-cta w-full rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-bold text-slate-950"
      >
        建立滑行打卡（滑完後可補填對照）
      </button>
    </form>
  );
}
