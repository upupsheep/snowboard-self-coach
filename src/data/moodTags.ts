export interface MoodTagOption {
  id: string;
  emoji: string;
  label: string;
}

export const MOOD_TAG_OPTIONS: MoodTagOption[] = [
  { id: 'powder', emoji: '☁️', label: '粉雪超爽' },
  { id: 'icy', emoji: '🧊', label: '冰面很滑' },
  { id: 'breakthrough', emoji: '🔥', label: '換刃開竅' },
  { id: 'legs-burn', emoji: '🦵', label: '大腿炸裂' },
  { id: 'ate-snow', emoji: '💥', label: '吃雪一次' },
  { id: 'bluebird', emoji: '☀️', label: '視野極佳' },
];

export const MOOD_TAG_MAP: Record<string, MoodTagOption> = MOOD_TAG_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, MoodTagOption>
);
