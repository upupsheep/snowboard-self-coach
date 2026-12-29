import { WifiOff } from 'lucide-react';

interface OfflineBannerProps {
  isOnline: boolean;
}

export function OfflineBanner({ isOnline }: OfflineBannerProps) {
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="mb-3 flex items-center gap-2.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs font-medium text-amber-200"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
      <span>
        目前為離線模式：已完整保留所有教材、Drill、個人筆記與滑行打卡；連網後可播放 YouTube 影片。
      </span>
    </div>
  );
}
