import { cn } from "@/lib/utils";

interface PhaseHeaderProps {
  phase: string;
  round?: number;
  totalRounds?: number;
  className?: string;
}

export function PhaseHeader({ phase, round, totalRounds, className }: PhaseHeaderProps) {
  return (
    <div className={cn("flex flex-col items-center gap-1 text-center", className)}>
      {round != null && (
        <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground">
          Round {round}{totalRounds ? ` / ${totalRounds}` : ""}
        </p>
      )}
      <h2 className="text-lg font-bold tracking-tight text-foreground">{phase}</h2>
    </div>
  );
}
