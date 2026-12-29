import { useState } from 'react';
import { CalendarDays, Plus, Snowflake } from 'lucide-react';
import { PrePostCompareCard } from '../components/PrePostCompareCard';
import { RideLogForm } from '../components/RideLogForm';
import type { RideSessionLog, StageId } from '../types/domain';

interface LogPageProps {
  logs: RideSessionLog[];
  defaultStageId: StageId;
  onAddLog: (log: RideSessionLog) => void;
  onUpdateLog: (log: RideSessionLog) => void;
  onDeleteLog: (id: string) => void;
}

export function LogPage({
  logs,
  defaultStageId,
  onAddLog,
  onUpdateLog,
  onDeleteLog,
}: LogPageProps) {
  const [showForm, setShowForm] = useState(false);

  const uniqueDays = new Set(logs.map((l) => l.date)).size;
  const completedPairs = logs.filter((l) => Boolean(l.postSession)).length;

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
                onCompletePostSession={(target, post) =>
                  onUpdateLog({
                    ...target,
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
