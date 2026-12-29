import { LEARNING_STAGES } from '../data/stages';
import type {
  DailyChallengeState,
  ExperiencePreset,
  RideSessionLog,
  StageDrill,
  StageId,
  StageProgress,
} from '../types/domain';

export function buildInitialProgress(preset: ExperiencePreset): StageProgress[] {
  const now = new Date().toISOString();

  return LEARNING_STAGES.map((stage) => {
    if (preset === 'has_s_turn_refresher') {
      if (stage.track === 'refresher') {
        return {
          stageId: stage.id,
          status: 'unlocked',
          unlockedBy: 'preset_refresher',
          checkedItemIds: [],
          personalNote: '',
          updatedAt: now,
        };
      }
      if (stage.id === 'stage-5-speed-control' || stage.id === 'stage-8-switch-butter') {
        return {
          stageId: stage.id,
          status: 'unlocked',
          unlockedBy: 'preset_refresher',
          checkedItemIds: [],
          personalNote: '',
          updatedAt: now,
        };
      }
      return {
        stageId: stage.id,
        status: 'locked',
        unlockedBy: null,
        checkedItemIds: [],
        personalNote: '',
        updatedAt: now,
      };
    }

    // Pure beginner preset: Stage 1 unlocked by default
    return {
      stageId: stage.id,
      status: stage.order === 1 ? 'unlocked' : 'locked',
      unlockedBy: stage.order === 1 ? 'default' : null,
      checkedItemIds: [],
      personalNote: '',
      updatedAt: now,
    };
  });
}

/**
 * Re-evaluates stage completion and automatic unlocking based on self-checks & ride logs.
 * Preserves manual_skip and preset_refresher unlocks.
 */
export function evaluateProgression(
  currentList: StageProgress[],
  rideLogs: RideSessionLog[]
): StageProgress[] {
  const now = new Date().toISOString();
  const byId = new Map<StageId, StageProgress>();
  for (const item of currentList) {
    byId.set(item.stageId, { ...item });
  }

  // Ensure all 8 stages exist in the map
  for (const stage of LEARNING_STAGES) {
    if (!byId.has(stage.id)) {
      byId.set(stage.id, {
        stageId: stage.id,
        status: stage.order === 1 ? 'unlocked' : 'locked',
        unlockedBy: stage.order === 1 ? 'default' : null,
        checkedItemIds: [],
        personalNote: '',
        updatedAt: now,
      });
    }
  }

  const loggedStageIds = new Set(rideLogs.map((log) => log.stageId));

  // Pass 1: mark stages completed if all self-check items are checked
  for (const stage of LEARNING_STAGES) {
    const progress = byId.get(stage.id)!;
    const allChecked =
      stage.selfCheckItems.length > 0 &&
      stage.selfCheckItems.every((item) => progress.checkedItemIds.includes(item.id));

    if (progress.status !== 'locked' && allChecked) {
      progress.status = 'completed';
      if (!progress.completedAt) {
        progress.completedAt = now;
      }
    } else if (progress.status === 'completed' && !allChecked) {
      progress.status = 'unlocked';
    }
  }

  // Pass 2: unlock dependent stages when prerequisite is completed (or checked + logged)
  for (const stage of LEARNING_STAGES) {
    const progress = byId.get(stage.id)!;
    if (progress.status !== 'locked') continue;
    if (!stage.prerequisiteStageId) {
      progress.status = 'unlocked';
      progress.unlockedBy = 'default';
      continue;
    }

    const prereq = byId.get(stage.prerequisiteStageId);
    if (!prereq) continue;

    const prereqStage = LEARNING_STAGES.find((s) => s.id === stage.prerequisiteStageId);
    const hasMajorityChecks =
      prereqStage !== undefined &&
      prereq.checkedItemIds.length >= Math.max(1, prereqStage.selfCheckItems.length - 1);

    const canUnlock =
      prereq.status === 'completed' ||
      (hasMajorityChecks && loggedStageIds.has(stage.prerequisiteStageId));

    if (canUnlock) {
      progress.status = 'unlocked';
      progress.unlockedBy = 'criteria';
      progress.updatedAt = now;
    }
  }

  return LEARNING_STAGES.map((stage) => byId.get(stage.id)!);
}

export function getTodayDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface ResolvedDailyChallenge {
  state: DailyChallengeState;
  stageTitle: string;
  drill: StageDrill;
}

/**
 * Deterministically picks one drill for today from the rider's currently unlocked focus stages.
 */
export function resolveDailyChallenge(
  progressList: StageProgress[],
  savedState: DailyChallengeState | null,
  today: string = getTodayDateString()
): ResolvedDailyChallenge {
  // Prefer unlocked-not-completed stages in progression track first, then any unlocked stage
  const unlockedStages = LEARNING_STAGES.filter((stage) => {
    const p = progressList.find((item) => item.stageId === stage.id);
    return p && p.status !== 'locked';
  });

  const activeFocusStages = unlockedStages.filter((stage) => {
    const p = progressList.find((item) => item.stageId === stage.id);
    return p?.status === 'unlocked';
  });

  const pool = activeFocusStages.length > 0 ? activeFocusStages : unlockedStages;
  const effectivePool = pool.length > 0 ? pool : [LEARNING_STAGES[0]];

  // If saved state matches today and drill still exists, reuse it
  if (savedState && savedState.date === today) {
    const matchedStage = LEARNING_STAGES.find((s) => s.id === savedState.stageId);
    const matchedDrill = matchedStage?.drills.find((d) => d.id === savedState.drillId);
    if (matchedStage && matchedDrill) {
      return {
        state: savedState,
        stageTitle: matchedStage.title,
        drill: matchedDrill,
      };
    }
  }

  // Deterministic hash from YYYY-MM-DD
  let hash = 0;
  for (let i = 0; i < today.length; i += 1) {
    hash = (hash * 31 + today.charCodeAt(i)) % 100000;
  }

  const allDrills: { stageId: StageId; stageTitle: string; drill: StageDrill }[] = [];
  for (const stage of effectivePool) {
    for (const drill of stage.drills) {
      allDrills.push({ stageId: stage.id, stageTitle: stage.title, drill });
    }
  }

  const picked = allDrills[hash % allDrills.length];
  return {
    state: {
      date: today,
      stageId: picked.stageId,
      drillId: picked.drill.id,
      completed: false,
    },
    stageTitle: picked.stageTitle,
    drill: picked.drill,
  };
}

export interface RiderRank {
  level: number;
  title: string;
  badgeEmoji: string;
  nextMilestone: number | null;
}

const RIDER_RANKS: { minCompleted: number; rank: RiderRank }[] = [
  { minCompleted: 8, rank: { level: 6, title: '全山雪地制霸', badgeEmoji: '👑', nextMilestone: null } },
  { minCompleted: 6, rank: { level: 5, title: '刻滑雕刻師', badgeEmoji: '⚡', nextMilestone: 8 } },
  { minCompleted: 4, rank: { level: 4, title: '紅線控速手', badgeEmoji: '🏔️', nextMilestone: 6 } },
  { minCompleted: 2, rank: { level: 3, title: 'S-Turn 玩家', badgeEmoji: '🏂', nextMilestone: 4 } },
  { minCompleted: 1, rank: { level: 2, title: '落葉飄高手', badgeEmoji: '❄️', nextMilestone: 2 } },
  { minCompleted: 0, rank: { level: 1, title: '推坡小企鵝', badgeEmoji: '🐧', nextMilestone: 1 } },
];

export function getRiderRank(completedCount: number): RiderRank {
  for (const entry of RIDER_RANKS) {
    if (completedCount >= entry.minCompleted) {
      return entry.rank;
    }
  }
  return RIDER_RANKS[RIDER_RANKS.length - 1].rank;
}

