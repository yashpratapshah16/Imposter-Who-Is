import { cn } from "@/lib/utils";

interface GameCardProps {
  children: React.ReactNode;
  variant?: "default" | "accent" | "imposter" | "safe";
  className?: string;
  onClick?: () => void;
}

const variantClasses: Record<string, string> = {
  default:  "bg-card border-border",
  accent:   "bg-card border-game-accent/60 shadow-[0_0_20px_oklch(0.80_0.17_76/0.15)]",
  imposter: "bg-card border-game-imposter/60 shadow-[0_0_20px_oklch(0.65_0.22_25/0.2)]",
  safe:     "bg-card border-game-safe/60 shadow-[0_0_20px_oklch(0.70_0.17_145/0.15)]",
};

export function GameCard({ children, variant = "default", className, onClick }: GameCardProps) {
  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") onClick(); } : undefined}
      onClick={onClick}
      className={cn(
        "rounded-2xl border p-4 transition-all",
        variantClasses[variant],
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}
