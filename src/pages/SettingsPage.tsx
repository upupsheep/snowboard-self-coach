import { useRef, useState } from 'react';
import {
  Download,
  RotateCcw,
  Sun,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AppPreferences,
  ExperiencePreset,
  ExportBackupPayload,
} from '../types/domain';

interface SettingsPageProps {
  preferences: AppPreferences;
  isOnline: boolean;
  onUpdatePreferences: (next: AppPreferences) => void;
  onApplyPreset: (preset: ExperiencePreset) => void;
  onExportBackup: () => ExportBackupPayload;
  onImportBackup: (payload: ExportBackupPayload) => Promise<void>;
  onResetAll: () => Promise<void>;
}

export function SettingsPage({
  preferences,
  isOnline,
  onUpdatePreferences,
  onApplyPreset,
  onExportBackup,
  onImportBackup,
  onResetAll,
}: SettingsPageProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function notify(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3000);
  }

  function handleExport() {
    const payload = onExportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snowboard-coach-backup-${payload.exportedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('已匯出本機 JSON 備份檔');
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ExportBackupPayload;
      if (parsed.version !== 1 || !Array.isArray(parsed.stageProgress)) {
        throw new Error('備份檔格式不正確');
      }
      await onImportBackup(parsed);
      notify('已成功還原備份資料！');
    } catch {
      notify('匯入失敗：請確認選擇的是本 App 匯出的 JSON 備份檔');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleReset() {
    const confirmed = window.confirm(
      '確定要清除所有本機學習進度、筆記、滑行打卡與分析紀錄嗎？此動作無法復原。'
    );
    if (!confirmed) return;
    await onResetAll();
    notify('已重置所有本機資料');
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold tracking-wider text-[var(--accent-primary)]">
          PREFERENCES &amp; OFFLINE DATA
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          設定與離線備份
        </h1>
      </header>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-200"
        >
          {feedback}
        </div>
      )}

      {/* High-contrast snow mode & Reduced motion */}
      <section className="surface-card rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Sun className="h-4 w-4 text-amber-300" />
              <span>雪場強光高對比模式</span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              純黑底、高亮度邊框與放大字級，適合大太陽雪地反光環境閱讀。
            </p>
          </div>
          <button
            id="toggle-high-contrast-btn"
            type="button"
            role="switch"
            aria-checked={preferences.highContrastSnowMode}
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                highContrastSnowMode: !preferences.highContrastSnowMode,
              })
            }
            className={`touch-btn shrink-0 rounded-xl px-4 text-xs font-extrabold ${
              preferences.highContrastSnowMode
                ? 'bg-amber-400 text-slate-950'
                : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {preferences.highContrastSnowMode ? '已開啟' : '關閉中'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="min-w-0">
            <div className="text-sm font-bold text-[var(--text-primary)]">
              減少動態效果與震動
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              關閉慶祝飄雪、微動畫與手機觸覺震動（也會自動跟隨系統設定）。
            </p>
          </div>
          <button
            id="toggle-reduce-motion-btn"
            type="button"
            role="switch"
            aria-checked={Boolean(preferences.reduceMotion)}
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                reduceMotion: !preferences.reduceMotion,
              })
            }
            className={`touch-btn shrink-0 rounded-xl px-4 text-xs font-extrabold ${
              preferences.reduceMotion
                ? 'bg-[var(--accent-primary)] text-slate-950'
                : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {preferences.reduceMotion ? '已開啟' : '關閉中'}
          </button>
        </div>
      </section>

      {/* Rider Stance */}
      <section className="surface-card rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          慣用腳位（Stance）
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'regular', label: 'Regular 左腳前' },
              { id: 'goofy', label: 'Goofy 右腳前' },
              { id: 'unsure', label: '尚未確定' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                onUpdatePreferences({ ...preferences, riderStance: opt.id })
              }
              className={`touch-btn rounded-xl px-2 text-xs font-bold ${
                preferences.riderStance === opt.id
                  ? 'bg-[var(--accent-primary)] text-slate-950'
                  : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Experience Preset */}
      <section className="surface-card rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          學習起點模式
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          可隨時切換是否直接解鎖基礎回溫區（Stage 1–4），已寫的筆記與打卡皆會保留。
        </p>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => {
              onApplyPreset('has_s_turn_refresher');
              notify('已套用「已有 S Turn 基礎回溫」模式');
            }}
            className={`touch-btn rounded-xl px-3.5 text-left text-xs font-bold ${
              preferences.experiencePreset === 'has_s_turn_refresher'
                ? 'bg-[var(--accent-primary)] text-slate-950'
                : 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
            }`}
          >
            已有基礎（解鎖 Stage 1–5 與 Stage 8 趣味分支）
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyPreset('beginner');
              notify('已切換為「從零開始」模式');
            }}
            className={`touch-btn rounded-xl px-3.5 text-left text-xs font-bold ${
              preferences.experiencePreset === 'beginner'
                ? 'bg-[var(--accent-primary)] text-slate-950'
                : 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
            }`}
          >
            從零開始（僅預設開放 Stage 1 落葉飄）
          </button>
        </div>
      </section>

      {/* Network & Local Storage Backup */}
      <section className="surface-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[var(--text-primary)]">目前連線狀態</span>
          <span
            className={`inline-flex items-center gap-1.5 font-bold ${
              isOnline ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
            {isOnline ? '已連線（可播放影片與載入模型）' : '離線中（教材與筆記本機運作）'}
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={handleImport}
          className="hidden"
        />

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleExport}
            className="touch-btn flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface-elevated)] px-3 text-xs font-bold text-[var(--text-primary)]"
          >
            <Download className="h-4 w-4" />
            匯出 JSON 備份
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="touch-btn flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface-elevated)] px-3 text-xs font-bold text-[var(--text-primary)]"
          >
            <Upload className="h-4 w-4" />
            匯入還原
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="touch-btn flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-bold text-rose-300"
        >
          <RotateCcw className="h-4 w-4" />
          清除所有本機資料
        </button>
      </section>
    </div>
  );
}
