import { useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import {
  CelebrationModal,
  type CelebrationPayload,
} from './components/CelebrationModal';
import { CourseCardModal } from './components/CourseCardModal';
import { FeedbackToast } from './components/FeedbackToast';
import { OfflineBanner } from './components/OfflineBanner';
import { PhrasebookModal } from './components/PhrasebookModal';
import { StageDetailModal } from './components/StageDetailModal';
import { getCourseCardById } from './data/snowSenseiCourse';
import { getStageById } from './data/stages';
import {
  clearAllDatabaseData,
  deleteAnalysisRecord,
  deleteCustomVideo,
  deleteRideLog,
  getAllAnalysisRecords,
  getAllRideLogs,
  getAllSavedVideos,
  getAllStageProgress,
  restoreDatabaseData,
  saveAllStageProgress,
  saveAnalysisRecord,
  saveCustomVideo,
  saveRideLog,
  saveStageProgress,
} from './lib/db';
import { pickEncouragement, triggerHaptic } from './lib/feedback';
import {
  clearLocalPreferences,
  DEFAULT_COURSE_PROGRESS,
  DEFAULT_PREFERENCES,
  loadCourseStudyProgress,
  loadDailyChallengeState,
  loadPreferences,
  saveCourseStudyProgress,
  saveDailyChallengeState,
  savePreferences,
} from './lib/preferences';
import {
  buildInitialProgress,
  evaluateProgression,
  getRiderRank,
  resolveDailyChallenge,
} from './lib/progression';
import { AnalyzePage } from './pages/AnalyzePage';
import { LearnPage } from './pages/LearnPage';
import { LogPage } from './pages/LogPage';
import { SettingsPage } from './pages/SettingsPage';
import type {
  ActiveTab,
  AppPreferences,
  CourseStudyProgress,
  DailyChallengeState,
  ExperiencePreset,
  ExportBackupPayload,
  MotionAnalysisRecord,
  RideSessionLog,
  SavedYouTubeVideo,
  StageId,
  StageProgress,
} from './types/domain';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('learn');
  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    loadPreferences()
  );
  const [progressList, setProgressList] = useState<StageProgress[]>(() =>
    buildInitialProgress(loadPreferences().experiencePreset)
  );
  const [savedVideos, setSavedVideos] = useState<SavedYouTubeVideo[]>([]);
  const [rideLogs, setRideLogs] = useState<RideSessionLog[]>([]);
  const [analysisRecords, setAnalysisRecords] = useState<MotionAnalysisRecord[]>([]);
  const [dailyState, setDailyState] = useState<DailyChallengeState | null>(() =>
    loadDailyChallengeState()
  );
  const [courseStudyProgress, setCourseStudyProgress] =
    useState<CourseStudyProgress>(() => loadCourseStudyProgress());
  const [openStageId, setOpenStageId] = useState<StageId | null>(null);
  const [openCourseCardId, setOpenCourseCardId] = useState<string | null>(null);
  const [phrasebookOpen, setPhrasebookOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  function showToast(message: string) {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2200);
  }

  // Sync high-contrast snow mode & reduced-motion attributes on <html>
  useEffect(() => {
    document.documentElement.dataset.snowContrast = preferences.highContrastSnowMode
      ? 'high'
      : 'normal';
    document.documentElement.dataset.reduceMotion = preferences.reduceMotion
      ? 'true'
      : 'false';
    savePreferences(preferences);
  }, [preferences]);

  // Listen for online / offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Hydrate persisted data from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const [storedProgress, storedVideos, storedLogs, storedAnalysis] =
          await Promise.all([
            getAllStageProgress(),
            getAllSavedVideos(),
            getAllRideLogs(),
            getAllAnalysisRecords(),
          ]);

        if (cancelled) return;

        const initialProgress =
          storedProgress.length > 0
            ? evaluateProgression(storedProgress, storedLogs)
            : buildInitialProgress(preferences.experiencePreset);

        if (storedProgress.length === 0) {
          await saveAllStageProgress(initialProgress);
        }

        setProgressList(initialProgress);
        setSavedVideos(storedVideos);
        setRideLogs(storedLogs);
        setAnalysisRecords(storedAnalysis);
      } catch {
        // Fallback to in-memory initial progress if IndexedDB is unavailable
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const dailyChallenge = useMemo(
    () => resolveDailyChallenge(progressList, dailyState),
    [progressList, dailyState]
  );

  function handleSelectPreset(preset: ExperiencePreset) {
    const nextPrefs: AppPreferences = {
      ...preferences,
      experiencePreset: preset,
      onboardingCompleted: true,
      selectedStageId:
        preset === 'has_s_turn_refresher'
          ? 'stage-5-speed-control'
          : 'stage-1-falling-leaf',
    };
    setPreferences(nextPrefs);

    // Preserve existing notes and checked items when switching presets
    const template = buildInitialProgress(preset);
    const merged = template.map((base) => {
      const existing = progressList.find((p) => p.stageId === base.stageId);
      if (!existing) return base;
      return {
        ...base,
        checkedItemIds: existing.checkedItemIds,
        fixedMistakeIds: existing.fixedMistakeIds,
        completedAt: existing.completedAt,
        personalNote: existing.personalNote,
        status:
          existing.status === 'completed'
            ? 'completed'
            : base.status,
      };
    });
    const evaluated = evaluateProgression(merged, rideLogs);
    setProgressList(evaluated);
    void saveAllStageProgress(evaluated);
  }

  function handleToggleDailyChallenge() {
    const willComplete = !dailyChallenge.state.completed;
    const next: DailyChallengeState = {
      ...dailyChallenge.state,
      completed: willComplete,
      completedAt: willComplete ? new Date().toISOString() : undefined,
    };
    setDailyState(next);
    saveDailyChallengeState(next);

    if (willComplete) {
      triggerHaptic(25, preferences.reduceMotion);
      showToast(pickEncouragement('daily'));
    }
  }

  function handleToggleCheckItem(stageId: StageId, itemId: string) {
    const prevTarget = progressList.find((p) => p.stageId === stageId);
    const wasChecked = prevTarget?.checkedItemIds.includes(itemId) ?? false;
    const prevCompletedCount = progressList.filter(
      (p) => p.status === 'completed'
    ).length;
    const prevLockedIds = new Set(
      progressList.filter((p) => p.status === 'locked').map((p) => p.stageId)
    );

    const updated = progressList.map((p) => {
      if (p.stageId !== stageId) return p;
      const exists = p.checkedItemIds.includes(itemId);
      const nextChecked = exists
        ? p.checkedItemIds.filter((id) => id !== itemId)
        : [...p.checkedItemIds, itemId];
      return {
        ...p,
        checkedItemIds: nextChecked,
        updatedAt: new Date().toISOString(),
      };
    });
    const evaluated = evaluateProgression(updated, rideLogs);
    setProgressList(evaluated);
    void saveAllStageProgress(evaluated);

    if (!wasChecked) {
      const nextTarget = evaluated.find((p) => p.stageId === stageId);
      const justCompleted =
        prevTarget?.status !== 'completed' && nextTarget?.status === 'completed';

      if (justCompleted) {
        const nextCompletedCount = evaluated.filter(
          (p) => p.status === 'completed'
        ).length;
        const prevRank = getRiderRank(prevCompletedCount);
        const nextRank = getRiderRank(nextCompletedCount);
        const newlyUnlocked = evaluated.find(
          (p) => prevLockedIds.has(p.stageId) && p.status === 'unlocked'
        );

        triggerHaptic([30, 50, 40], preferences.reduceMotion);
        setCelebration({
          completedStageTitle: getStageById(stageId).title,
          unlockedStageTitle: newlyUnlocked
            ? getStageById(newlyUnlocked.stageId).title
            : null,
          rank: nextRank,
          rankedUp: nextRank.level > prevRank.level,
        });
      } else {
        triggerHaptic(20, preferences.reduceMotion);
        showToast(pickEncouragement('check'));
      }
    }
  }

  function handleToggleFixedMistake(stageId: StageId, mistakeId: string) {
    const prevTarget = progressList.find((p) => p.stageId === stageId);
    const prevFixed = prevTarget?.fixedMistakeIds ?? [];
    const wasFixed = prevFixed.includes(mistakeId);

    const updated = progressList.map((p) => {
      if (p.stageId !== stageId) return p;
      const current = p.fixedMistakeIds ?? [];
      const next = current.includes(mistakeId)
        ? current.filter((id) => id !== mistakeId)
        : [...current, mistakeId];
      return {
        ...p,
        fixedMistakeIds: next,
        updatedAt: new Date().toISOString(),
      };
    });

    setProgressList(updated);
    const target = updated.find((p) => p.stageId === stageId);
    if (target) void saveStageProgress(target);

    if (!wasFixed) {
      triggerHaptic(25, preferences.reduceMotion);
      showToast('🏅 壞習慣排雷成功！已收進滑行日記徽章牆');
    }
  }

  function handleSaveNote(stageId: StageId, note: string) {
    const updated = progressList.map((p) =>
      p.stageId === stageId
        ? { ...p, personalNote: note, updatedAt: new Date().toISOString() }
        : p
    );
    setProgressList(updated);
    const target = updated.find((p) => p.stageId === stageId);
    if (target) void saveStageProgress(target);
  }

  function handleManualUnlock(stageId: StageId) {
    const updated = progressList.map((p) =>
      p.stageId === stageId
        ? {
            ...p,
            status: 'unlocked' as const,
            unlockedBy: 'manual_skip' as const,
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    setProgressList(updated);
    void saveAllStageProgress(updated);
    triggerHaptic(25, preferences.reduceMotion);
    showToast(pickEncouragement('unlock'));
  }

  function handleAddCustomVideo(
    stageId: StageId,
    videoId: string,
    title: string,
    url: string
  ) {
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `vid-${Date.now()}`;
    const item: SavedYouTubeVideo = {
      id,
      stageId,
      videoId,
      title,
      url,
      createdAt: new Date().toISOString(),
    };
    setSavedVideos((prev) => [item, ...prev]);
    void saveCustomVideo(item);
  }

  function handleDeleteCustomVideo(id: string) {
    setSavedVideos((prev) => prev.filter((v) => v.id !== id));
    void deleteCustomVideo(id);
  }

  function handleAddRideLog(log: RideSessionLog) {
    const nextLogs = [log, ...rideLogs];
    setRideLogs(nextLogs);
    void saveRideLog(log);

    const evaluated = evaluateProgression(progressList, nextLogs);
    setProgressList(evaluated);
    void saveAllStageProgress(evaluated);
  }

  function handleUpdateRideLog(log: RideSessionLog) {
    const nextLogs = rideLogs.map((l) => (l.id === log.id ? log : l));
    setRideLogs(nextLogs);
    void saveRideLog(log);
  }

  function handleDeleteRideLog(id: string) {
    setRideLogs((prev) => prev.filter((l) => l.id !== id));
    void deleteRideLog(id);
  }

  function handleSaveAnalysisRecord(record: MotionAnalysisRecord) {
    setAnalysisRecords((prev) => [record, ...prev]);
    void saveAnalysisRecord(record);
  }

  function handleDeleteAnalysisRecord(id: string) {
    setAnalysisRecords((prev) => prev.filter((r) => r.id !== id));
    void deleteAnalysisRecord(id);
  }

  function handleOpenCourseCard(cardId: string) {
    setOpenCourseCardId(cardId);
    const next: CourseStudyProgress = {
      ...courseStudyProgress,
      lastOpenedCardId: cardId,
      updatedAt: new Date().toISOString(),
    };
    setCourseStudyProgress(next);
    saveCourseStudyProgress(next);
  }

  function handleToggleCourseUnitComplete(unitKey: string) {
    const exists = courseStudyProgress.completedUnitKeys.includes(unitKey);
    const nextKeys = exists
      ? courseStudyProgress.completedUnitKeys.filter((k) => k !== unitKey)
      : [...courseStudyProgress.completedUnitKeys, unitKey];
    const next: CourseStudyProgress = {
      ...courseStudyProgress,
      completedUnitKeys: nextKeys,
      updatedAt: new Date().toISOString(),
    };
    setCourseStudyProgress(next);
    saveCourseStudyProgress(next);

    if (!exists) {
      triggerHaptic(20, preferences.reduceMotion);
      showToast('✅ 單元打卡完成！離全山制霸又近一步');
    }
  }

  function handleToggleCourseFixedMistake(mistakeId: string) {
    const exists = courseStudyProgress.fixedMistakeIds.includes(mistakeId);
    const nextIds = exists
      ? courseStudyProgress.fixedMistakeIds.filter((id) => id !== mistakeId)
      : [...courseStudyProgress.fixedMistakeIds, mistakeId];
    const next: CourseStudyProgress = {
      ...courseStudyProgress,
      fixedMistakeIds: nextIds,
      updatedAt: new Date().toISOString(),
    };
    setCourseStudyProgress(next);
    saveCourseStudyProgress(next);

    if (!exists) {
      triggerHaptic(25, preferences.reduceMotion);
      showToast('🏅 已掌握這項錯誤修正！上雪道記得用出來');
    }
  }

  function handleSaveCourseCardNote(cardId: string, note: string) {
    const next: CourseStudyProgress = {
      ...courseStudyProgress,
      notesByCard: {
        ...courseStudyProgress.notesByCard,
        [cardId]: note,
      },
      updatedAt: new Date().toISOString(),
    };
    setCourseStudyProgress(next);
    saveCourseStudyProgress(next);
  }

  function handleExportBackup(): ExportBackupPayload {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      preferences,
      stageProgress: progressList,
      savedVideos,
      rideLogs,
      analysisRecords,
      courseStudyProgress,
    };
  }

  async function handleImportBackup(payload: ExportBackupPayload): Promise<void> {
    await restoreDatabaseData({
      stageProgress: payload.stageProgress,
      savedVideos: payload.savedVideos ?? [],
      rideLogs: payload.rideLogs ?? [],
      analysisRecords: payload.analysisRecords ?? [],
    });
    if (payload.preferences) {
      setPreferences(payload.preferences);
    }
    if (payload.courseStudyProgress) {
      setCourseStudyProgress(payload.courseStudyProgress);
      saveCourseStudyProgress(payload.courseStudyProgress);
    }
    setProgressList(
      evaluateProgression(payload.stageProgress, payload.rideLogs ?? [])
    );
    setSavedVideos(payload.savedVideos ?? []);
    setRideLogs(payload.rideLogs ?? []);
    setAnalysisRecords(payload.analysisRecords ?? []);
  }

  async function handleResetAll(): Promise<void> {
    await clearAllDatabaseData();
    clearLocalPreferences();
    const freshPrefs = { ...DEFAULT_PREFERENCES };
    const freshProgress = buildInitialProgress(freshPrefs.experiencePreset);
    await saveAllStageProgress(freshProgress);
    setPreferences(freshPrefs);
    setProgressList(freshProgress);
    setSavedVideos([]);
    setRideLogs([]);
    setAnalysisRecords([]);
    setDailyState(null);
    setCourseStudyProgress({ ...DEFAULT_COURSE_PROGRESS });
  }

  const openStage = openStageId ? getStageById(openStageId) : null;
  const openStageProgress = openStageId
    ? progressList.find((p) => p.stageId === openStageId) ?? progressList[0]
    : null;
  const openCourseCard = openCourseCardId
    ? getCourseCardById(openCourseCardId) ?? null
    : null;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <main className="mx-auto max-w-md px-4 pt-4 pb-28">
        <OfflineBanner isOnline={isOnline} />

        {activeTab === 'learn' && (
          <LearnPage
            progressList={progressList}
            dailyChallenge={dailyChallenge}
            onboardingCompleted={preferences.onboardingCompleted}
            courseStudyProgress={courseStudyProgress}
            onSelectPreset={handleSelectPreset}
            onToggleDailyChallenge={handleToggleDailyChallenge}
            onOpenStage={setOpenStageId}
            onOpenCourseCard={handleOpenCourseCard}
            onOpenPhrasebook={() => setPhrasebookOpen(true)}
          />
        )}

        {activeTab === 'analyze' && (
          <AnalyzePage
            defaultStageId={preferences.selectedStageId}
            records={analysisRecords}
            onSaveRecord={handleSaveAnalysisRecord}
            onDeleteRecord={handleDeleteAnalysisRecord}
          />
        )}

        {activeTab === 'log' && (
          <LogPage
            logs={rideLogs}
            progressList={progressList}
            defaultStageId={preferences.selectedStageId}
            onAddLog={handleAddRideLog}
            onUpdateLog={handleUpdateRideLog}
            onDeleteLog={handleDeleteRideLog}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            preferences={preferences}
            isOnline={isOnline}
            onUpdatePreferences={setPreferences}
            onApplyPreset={handleSelectPreset}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      {openStage && openStageProgress && (
        <StageDetailModal
          stage={openStage}
          progress={openStageProgress}
          customVideos={savedVideos.filter((v) => v.stageId === openStage.id)}
          isOnline={isOnline}
          onClose={() => setOpenStageId(null)}
          onToggleCheckItem={handleToggleCheckItem}
          onToggleFixedMistake={handleToggleFixedMistake}
          onSaveNote={handleSaveNote}
          onManualUnlock={handleManualUnlock}
          onAddCustomVideo={handleAddCustomVideo}
          onDeleteCustomVideo={handleDeleteCustomVideo}
        />
      )}

      {openCourseCard && (
        <CourseCardModal
          card={openCourseCard}
          studyProgress={courseStudyProgress}
          isOnline={isOnline}
          onClose={() => setOpenCourseCardId(null)}
          onToggleUnitComplete={handleToggleCourseUnitComplete}
          onToggleFixedMistake={handleToggleCourseFixedMistake}
          onSaveCardNote={handleSaveCourseCardNote}
          onJumpToStage={(stageId) => {
            setOpenCourseCardId(null);
            setOpenStageId(stageId);
          }}
        />
      )}

      {phrasebookOpen && (
        <PhrasebookModal onClose={() => setPhrasebookOpen(false)} />
      )}
      <FeedbackToast message={toastMessage} />

      {celebration && (
        <CelebrationModal
          payload={celebration}
          onClose={() => setCelebration(null)}
        />
      )}
    </div>
  );
}

export default App;
