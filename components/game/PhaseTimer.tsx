import { cn } from "@/lib/utils";
import { Timer } from "lucide-react";

interface PhaseTimerProps {
  seconds: number;
  totalSeconds?: number;
  className?: string;
}

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m > 0) return `${m}:${String(sec).padStart(2, "0")}`;
  return `${sec}s`;
}

export function PhaseTimer({ seconds, totalSeconds, className }: PhaseTimerProps) {
  const pct = totalSeconds ? Math.max(0, seconds / totalSeconds) : 1;
  const urgent = pct <= 0.25;
  const warning = pct <= 0.5;

  return (
    <div
      className={cn(
        "flex items-center gap-2 font-mono font-bold tabular-nums text-sm",
        urgent ? "text-game-danger" : warning ? "text-game-warning" : "text-muted-foreground",
        className
      )}
      aria-live="polite"
      aria-label={`${formatTime(seconds)} remaining`}
    >
      <Timer className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{formatTime(seconds)}</span>
    </div>
  );
}
