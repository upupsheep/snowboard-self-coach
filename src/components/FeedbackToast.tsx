import { CheckCircle2 } from 'lucide-react';

interface FeedbackToastProps {
  message: string | null;
}

export function FeedbackToast({ message }: FeedbackToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex justify-center px-4"
    >
      <div className="animate-toast-in flex max-w-sm items-center gap-2 rounded-2xl border border-emerald-400/60 bg-slate-950/95 px-4 py-2.5 text-xs font-bold text-emerald-200 shadow-lg backdrop-blur-md">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>{message}</span>
      </div>
    </div>
  );
}
