import { BookOpen, ClipboardList, ScanLine, Settings } from 'lucide-react';
import type { ActiveTab } from '../types/domain';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof BookOpen }[] = [
  { id: 'learn', label: '學習地圖', icon: BookOpen },
  { id: 'analyze', label: '動作分析', icon: ScanLine },
  { id: 'log', label: '滑行日記', icon: ClipboardList },
  { id: 'settings', label: '設定', icon: Settings },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="主導覽列"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md safe-bottom"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 pt-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              id={`nav-tab-${id}`}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`touch-btn flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-sky-500/15 text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
