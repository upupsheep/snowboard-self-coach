import type { AppPreferences, DailyChallengeState } from '../types/domain';

const PREFS_KEY = 'snowboard_coach_prefs_v1';
const DAILY_CHALLENGE_KEY = 'snowboard_coach_daily_v1';

export const DEFAULT_PREFERENCES: AppPreferences = {
  highContrastSnowMode: false,
  selectedStageId: 'stage-5-speed-control',
  riderStance: 'unsure',
  experiencePreset: 'has_s_turn_refresher',
  onboardingCompleted: false,
  reduceMotion: false,
};

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors on restricted environments
  }
}

export function loadDailyChallengeState(): DailyChallengeState | null {
  try {
    const raw = localStorage.getItem(DAILY_CHALLENGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DailyChallengeState;
  } catch {
    return null;
  }
}

export function saveDailyChallengeState(state: DailyChallengeState): void {
  try {
    localStorage.setItem(DAILY_CHALLENGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function clearLocalPreferences(): void {
  try {
    localStorage.removeItem(PREFS_KEY);
    localStorage.removeItem(DAILY_CHALLENGE_KEY);
  } catch {
    // Ignore
  }
}
