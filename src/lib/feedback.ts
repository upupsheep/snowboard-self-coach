const CHECK_PHRASES = [
  '這趟膝蓋有鬆，漂亮！',
  '不卡刃就是今天的 MVP！',
  '前腳有穩住，節奏越來越順了！',
  '動作肌肉記憶 +1，繼續保持！',
  '距離流暢刻滑又近一步！',
];

const DAILY_PHRASES = [
  '今日一招收工！纜車上犒賞自己一下 ☕',
  '打卡成功！每一趟小練習都在累積板感 🏂',
  '今天這招練得紮實，下趟會更順！',
];

const UNLOCK_PHRASES = [
  '雪道新里程碑解鎖！準備挑戰下一關 🏔️',
  '階段通關！你的板感正式升級 ⚡',
];

let phraseCursor = 0;

export function shouldReduceMotion(userPref?: boolean): boolean {
  if (userPref) return true;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function triggerHaptic(
  pattern: number | number[] = 25,
  userReduceMotion?: boolean
): void {
  if (shouldReduceMotion(userReduceMotion)) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Gracefully ignore on browsers without Vibration API support (e.g. iOS Safari)
  }
}

export function pickEncouragement(kind: 'check' | 'daily' | 'unlock'): string {
  const pool =
    kind === 'daily'
      ? DAILY_PHRASES
      : kind === 'unlock'
        ? UNLOCK_PHRASES
        : CHECK_PHRASES;
  const picked = pool[phraseCursor % pool.length];
  phraseCursor += 1;
  return picked;
}
