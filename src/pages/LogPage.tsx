import { useMemo, useState } from 'react';
import { Award, CalendarDays, Plus, Snowflake } from 'lucide-react';
import { PrePostCompareCard } from '../components/PrePostCompareCard';
import { RideLogForm } from '../components/RideLogForm';
import { LEARNING_STAGES } from '../data/stages';
import type {
  RideSessionLog,
  StageId,
  StageProgress,
} from '../types/domain';

interface LogPageProps {
  logs: RideSessionLog[];
  progressList: StageProgress[];
  defaultStageId: StageId;
  onAddLog: (log: RideSessionLog) => void;
  onUpdateLog: (log: RideSessionLog) => void;
  onDeleteLog: (id: string) => void;
}

export function LogPage({
  logs,
  progressList,
  defaultStageId,
  onAddLog,
  onUpdateLog,
  onDeleteLog,
}: LogPageProps) {
  const [showForm, setShowForm] = useState(false);

  const uniqueDays = new Set(logs.map((l) => l.date)).size;
  const completedPairs = logs.filter((l) => Boolean(l.postSession)).length;

  const collectedBadges = useMemo(() => {
    const fixedSet = new Set(
      progressList.flatMap((p) => p.fixedMistakeIds ?? [])
    );
    const items: { id: string; stageOrder: number; label: string }[] = [];
    for (const stage of LEARNING_STAGES) {
      for (const m of stage.mistakes) {
        if (fixedSet.has(m.id)) {
          items.push({
            id: m.id,
            stageOrder: stage.order,
            label: m.mistake,
          });
        }
      }
    }
    return items;
  }, [progressList]);

  const totalMistakes = useMemo(
    () => LEARNING_STAGES.reduce((sum, s) => sum + s.mistakes.length, 0),
    []
  );

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold tracking-wider text-[var(--accent-primary)]">
            SEASON RIDE LOG
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            滑行日記與自評
          </h1>
        </div>
        <div className="surface-card rounded-xl px-3 py-1.5 text-right">
          <div className="text-[11px] text-[var(--text-secondary)]">本季天數</div>
          <div className="text-sm font-extrabold text-[var(--accent-action)]">
            {uniqueDays} 天
          </div>
        </div>
      </header>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="surface-card rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <Snowflake className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>總打卡趟次</span>
          </div>
          <div className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
            {logs.length}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <CalendarDays className="h-4 w-4 text-emerald-400" />
            <span>完成前後對照</span>
          </div>
          <div className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
            {completedPairs}
          </div>
        </div>
      </div>

      {/* Compact Horizontal Fixed-Mistake Badges Strip */}
      <section className="surface-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-primary)]">
            <Award className="h-4 w-4 text-amber-300" />
            <span>壞習慣排雷徽章</span>
          </div>
          <span className="text-[11px] font-bold text-amber-300">
            {collectedBadges.length} / {totalMistakes}
          </span>
        </div>

        {collectedBadges.length === 0 ? (
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            在任一階段教材的「常見錯誤」點選「我克服這個壞習慣了」，就會收集成排雷徽章顯示在這裡！
          </p>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {collectedBadges.map((badge) => (
              <div
                key={badge.id}
                className="surface-elevated flex max-w-[200px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-400/40 px-2.5 py-2 text-xs"
              >
                <span className="shrink-0">🏅</span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-emerald-300">
                    Stage {badge.stageOrder} 排雷
                  </div>
                  <div className="truncate font-semibold text-[var(--text-primary)]">
                    {badge.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {!showForm ? (
        <button
          id="open-ride-log-form-btn"
          type="button"
          onClick={() => setShowForm(true)}
          className="touch-cta flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-action)] px-4 text-sm font-extrabold text-slate-950"
        >
          <Plus className="h-5 w-5" />
          新增雪季滑行打卡（滑前自評）
        </button>
      ) : (
        <RideLogForm
          defaultStageId={defaultStageId}
          onSubmit={(log) => {
            onAddLog(log);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Logs list */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
          滑行前後自評對照紀錄
        </h2>
        {logs.length === 0 ? (
          <div className="surface-card rounded-2xl px-6 py-10 text-center">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              尚未建立任何滑行打卡
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              上纜車前記下這趟最想專注的 1 個動作與自信度，滑完再回填體感，進步最有感！
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <PrePostCompareCard
                key={log.id}
                log={log}
                onCompletePostSession={(target, post, moodTags) =>
                  onUpdateLog({
                    ...target,
                    moodTags,
                    postSession: post,
                    updatedAt: new Date().toISOString(),
                  })
                }
                onDelete={onDeleteLog}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
