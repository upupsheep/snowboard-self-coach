// ==========================================
// 1. 學習教材（靜態內建資料，隨 PWA 離線快取）
// ==========================================
export type StageId =
  | 'stage-1-falling-leaf'
  | 'stage-2-j-turn'
  | 'stage-3-c-turn'
  | 'stage-4-s-turn'
  | 'stage-5-speed-control'
  | 'stage-6-active-edge'
  | 'stage-7-basic-carving'
  | 'stage-8-switch-butter';

export type StageTrack = 'refresher' | 'progression';

export interface StageDrill {
  id: string;
  title: string;
  environment: 'indoor' | 'resort' | 'both';
  summary: string;
  steps: string[];
  targetReps: string;
}

export interface StageMistake {
  id: string;
  mistake: string;
  whyItHappens: string;
  fixTip: string;
}

export interface CuratedVideo {
  id: string;
  videoId: string;
  title: string;
  channel: string;
  language: 'zh-TW' | 'zh-CN' | 'en';
  focusTag: string;
}

export interface VideoSearchLink {
  id: string;
  label: string;
  query: string;
  language: 'zh' | 'en' | 'ja';
}

export interface LearningStage {
  id: StageId;
  order: number;
  track: StageTrack;
  title: string;
  subtitle: string;
  goal: string;
  prerequisiteStageId: StageId | null;
  keyPoints: string[];
  mistakes: StageMistake[];
  drills: StageDrill[];
  selfCheckItems: { id: string; label: string }[];
  curatedVideos: CuratedVideo[];
  officialSearchLinks: VideoSearchLink[];
}

// ==========================================
// 2. 使用者進度與自訂資源（IndexedDB）
// ==========================================
export interface StageProgress {
  stageId: StageId;
  status: 'locked' | 'unlocked' | 'completed';
  unlockedBy: 'default' | 'preset_refresher' | 'criteria' | 'manual_skip' | null;
  checkedItemIds: string[];
  personalNote: string;
  updatedAt: string;
  /** 本階段首次通關時間（供成就與升級儀式記錄，相容舊資料） */
  completedAt?: string;
  /** 預留供下一輪「常見錯誤排雷徽章」使用（相容舊資料） */
  fixedMistakeIds?: string[];
}

export interface SavedYouTubeVideo {
  id: string;
  stageId: StageId;
  videoId: string;
  title: string;
  url: string;
  createdAt: string;
}

// ==========================================
// 3. 輕量遊戲化：打卡、每日一招、滑行前後自評
// ==========================================
export type RidingLocationType = 'tw_indoor' | 'jp_resort' | 'other_resort';

export interface RideSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  locationType: RidingLocationType;
  locationName: string;
  stageId: StageId;
  dailyDrillCompleted: boolean;
  /** 預留供下一輪「滑行體感 Emoji 標籤」使用（相容舊資料） */
  moodTags?: string[];
  preSession: {
    focusGoal: string;
    confidence: 1 | 2 | 3 | 4 | 5;
  };
  postSession?: {
    achievedConfidence: 1 | 2 | 3 | 4 | 5;
    whatWorked: string;
    nextFocus: string;
    completedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DailyChallengeState {
  date: string; // YYYY-MM-DD
  stageId: StageId;
  drillId: string;
  completed: boolean;
  completedAt?: string;
}

// ==========================================
// 4. AI 動作分析紀錄（IndexedDB，不存原始影片）
// ==========================================
export type CheckStatus = 'good' | 'adjust' | 'unclear';

export interface CheckMetricBar {
  /** 約略整數讀值（用於綠區進度條標記點） */
  value: number;
  /** 視覺進度條最小值與最大值 */
  scaleMin: number;
  scaleMax: number;
  /** 安全綠區上下界 */
  greenMin: number;
  greenMax: number;
  /** 顯示文案，例如 "屈膝約 28°" */
  valueLabel: string;
  /** 綠區說明，例如 "安全綠區 20°–55°" */
  rangeLabel: string;
}

export interface ActionableCheckItem {
  id: string;
  title: string;
  status: CheckStatus;
  observation: string;
  actionCue: string;
  /** 選填：僅於 QualityGate 通過時提供，相容舊版 IndexedDB 紀錄 */
  metric?: CheckMetricBar;
}

export interface PoseKeyframeSnapshot {
  timestampSec: number;
  thumbnailDataUrl: string;
  avgConfidence: number;
  personHeightRatio: number;
}

export interface MotionAnalysisRecord {
  id: string;
  createdAt: string;
  stageId: StageId;
  videoMeta: {
    fileName: string;
    durationSec: number;
    width: number;
    height: number;
  };
  qualityReport: {
    isReliable: boolean;
    validFrameRatio: number;
    avgConfidence: number;
    avgPersonHeightRatio: number;
    warnings: string[];
    reshootTips: string[];
  };
  checks: ActionableCheckItem[];
  keyframes: PoseKeyframeSnapshot[];
  providerName: string;
}

// ==========================================
// 5. 應用程式偏好設定（LocalStorage）
// ==========================================
export type ExperiencePreset = 'beginner' | 'has_s_turn_refresher';

export interface AppPreferences {
  highContrastSnowMode: boolean;
  selectedStageId: StageId;
  riderStance: 'regular' | 'goofy' | 'unsure';
  experiencePreset: ExperiencePreset;
  onboardingCompleted: boolean;
  /** 減少動態效果與震動回饋（搭配系統 prefers-reduced-motion） */
  reduceMotion?: boolean;
}

export type ActiveTab = 'learn' | 'analyze' | 'log' | 'settings';

// ==========================================
// 6. Snow Sensei 課程隨堂教材卡片（離線可用）
// ==========================================
export type CourseDiagramKey =
  | 'gear-fit'
  | 'dbs-stance'
  | 'falling-leaf'
  | 'c-to-s-turn'
  | 'unweighting-trio'
  | 'terrain-tactics'
  | 'style-trio'
  | 'offseason-training'
  | 'carving-setup'
  | 'carving-styles';

export interface CourseLessonSegment {
  time: string;
  label: string;
}

export interface CourseUnitSummary {
  key: string; // 例如 "ch2-u1"
  unitNo: number;
  title: string;
  duration: string;
  segments: CourseLessonSegment[];
}

export interface CourseCard {
  id: string;
  order: number;
  chapterNo: number;
  chapterTitle: string;
  planTier: 'standard' | 'carving_addon';
  title: string;
  subtitle: string;
  totalMinutes: number;
  goal: string;
  coachCue: string;
  diagramKey: CourseDiagramKey;
  diagramCaption: string;
  keyPoints: string[];
  mistakes: StageMistake[];
  drills: StageDrill[];
  units: CourseUnitSummary[];
  relatedStageIds: StageId[];
  sourceUrl: string;
}

export interface CourseStudyProgress {
  completedUnitKeys: string[];
  fixedMistakeIds: string[];
  notesByCard: Record<string, string>;
  lastOpenedCardId?: string;
  updatedAt: string;
}

export interface ExportBackupPayload {
  version: 1;
  exportedAt: string;
  preferences: AppPreferences;
  stageProgress: StageProgress[];
  savedVideos: SavedYouTubeVideo[];
  rideLogs: RideSessionLog[];
  analysisRecords: MotionAnalysisRecord[];
  courseStudyProgress?: CourseStudyProgress;
}
