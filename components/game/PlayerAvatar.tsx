import { cn } from "@/lib/utils";

interface PlayerAvatarProps {
  name: string;
  /** 'active' | 'ready' | 'voted' | 'eliminated' | 'idle' */
  status?: "active" | "ready" | "voted" | "eliminated" | "idle";
  isCurrentPlayer?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const statusDotColors: Record<string, string> = {
  active:    "bg-game-safe",
  ready:     "bg-game-safe",
  voted:     "bg-game-warning",
  eliminated:"bg-game-danger",
  idle:      "bg-muted-foreground",
};

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
};

function getInitials(name: string) {
  return name.trim().slice(0, 2).toUpperCase();
}

export function PlayerAvatar({
  name,
  status = "idle",
  isCurrentPlayer = false,
  size = "md",
  className,
}: PlayerAvatarProps) {
  return (
    <div className={cn("relative flex flex-col items-center gap-1", className)}>
      <div
        className={cn(
          "rounded-full flex items-center justify-center font-bold border-2 select-none",
          sizeClasses[size],
          isCurrentPlayer
            ? "border-game-accent text-game-accent-fg bg-game-accent"
            : "border-border bg-muted text-muted-foreground"
        )}
        aria-label={`${name}${isCurrentPlayer ? " (you)" : ""}`}
      >
        {getInitials(name)}
      </div>
      {/* Status dot */}
      <span
        className={cn(
          "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background",
          statusDotColors[status]
        )}
        aria-hidden="true"
      />
    </div>
  );
}
