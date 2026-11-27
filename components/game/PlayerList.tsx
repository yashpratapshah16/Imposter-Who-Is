import { PlayerAvatar } from "./PlayerAvatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { UserX } from "lucide-react";

export interface Player {
  id: string;
  name: string;
  status?: "active" | "ready" | "voted" | "eliminated" | "idle";
  isCurrentPlayer?: boolean;
  clue?: string;
}

interface PlayerListProps {
  players: Player[];
  showClues?: boolean;
  canKick?: boolean;
  onKick?: (playerId: string, playerName: string) => void;
  className?: string;
}

const statusLabel: Record<string, string> = {
  active:    "Playing",
  ready:     "Ready",
  voted:     "Voted",
  eliminated:"Eliminated",
  idle:      "Waiting",
};

export function PlayerList({
  players,
  showClues = false,
  canKick = false,
  onKick,
  className,
}: PlayerListProps) {
  return (
    <ul className={cn("flex flex-col gap-2 w-full", className)}>
      {players.map((player) => (
        <li
          key={player.id}
          className={cn(
            "flex items-center gap-3 rounded-xl p-3 transition-colors",
            player.status === "eliminated"
              ? "bg-muted/40 opacity-60"
              : "bg-card border border-border"
          )}
        >
          <PlayerAvatar
            name={player.name}
            status={player.status}
            isCurrentPlayer={player.isCurrentPlayer}
            size="sm"
          />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">
              {player.name}
              {player.isCurrentPlayer && (
                <span className="ml-1 text-xs text-muted-foreground">(you)</span>
              )}
            </p>
            {showClues && player.clue && (
              <p className="text-xs text-muted-foreground truncate">&ldquo;{player.clue}&rdquo;</p>
            )}
          </div>
          <Badge
            variant={player.status === "ready" || player.status === "active" ? "default" : "secondary"}
            className="text-xs shrink-0"
          >
            {statusLabel[player.status ?? "idle"]}
          </Badge>
          {canKick && !player.isCurrentPlayer && onKick && (
            <button
              type="button"
              onClick={() => onKick(player.id, player.name)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
              title={`Remove ${player.name}`}
              aria-label={`Remove ${player.name}`}
            >
              <UserX className="h-4 w-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
