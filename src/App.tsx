import { useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { OfflineBanner } from './components/OfflineBanner';
import { StageDetailModal } from './components/StageDetailModal';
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
import {
  clearLocalPreferences,
  DEFAULT_PREFERENCES,
  loadDailyChallengeState,
  loadPreferences,
  saveDailyChallengeState,
  savePreferences,
} from './lib/preferences';
import {
  buildInitialProgress,
  evaluateProgression,
  resolveDailyChallenge,
} from './lib/progression';
import { AnalyzePage } from './pages/AnalyzePage';
import { LearnPage } from './pages/LearnPage';
import { LogPage } from './pages/LogPage';
import { SettingsPage } from './pages/SettingsPage';
import type {
  ActiveTab,
  AppPreferences,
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
  const [openStageId, setOpenStageId] = useState<StageId | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Sync high-contrast snow mode attribute on <html>
  useEffect(() => {
    document.documentElement.dataset.snowContrast = preferences.highContrastSnowMode
      ? 'high'
      : 'normal';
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
    const next: DailyChallengeState = {
      ...dailyChallenge.state,
      completed: !dailyChallenge.state.completed,
      completedAt: !dailyChallenge.state.completed
        ? new Date().toISOString()
        : undefined,
    };
    setDailyState(next);
    saveDailyChallengeState(next);
  }

  function handleToggleCheckItem(stageId: StageId, itemId: string) {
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

  function handleExportBackup(): ExportBackupPayload {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      preferences,
      stageProgress: progressList,
      savedVideos,
      rideLogs,
      analysisRecords,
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
  }

  const openStage = openStageId ? getStageById(openStageId) : null;
  const openStageProgress = openStageId
    ? progressList.find((p) => p.stageId === openStageId) ?? progressList[0]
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
            onSelectPreset={handleSelectPreset}
            onToggleDailyChallenge={handleToggleDailyChallenge}
            onOpenStage={setOpenStageId}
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
          onSaveNote={handleSaveNote}
          onManualUnlock={handleManualUnlock}
          onAddCustomVideo={handleAddCustomVideo}
          onDeleteCustomVideo={handleDeleteCustomVideo}
        />
      )}
    </div>
  );
}

export default App;
