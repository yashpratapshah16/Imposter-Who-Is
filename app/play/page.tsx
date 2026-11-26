import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";
import { NavBack } from "@/components/layout/NavBack";
import { GameCard } from "@/components/game/GameCard";
import { Smartphone, Globe, ArrowRight } from "lucide-react";

export default function PlayModePage() {
  return (
    <div className="flex flex-col flex-1 min-h-dvh bg-background px-6 py-8 gap-6">
      <NavBack href="/" label="Home" />

      <div className="flex flex-col gap-2 mt-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Choose Mode</h1>
        <p className="text-sm text-muted-foreground">
          Play offline on one device, or create a private online room.
        </p>
      </div>

      <div className="flex flex-col gap-4 mt-2">
        {/* Offline */}
        <GameCard variant="accent" className="p-0 overflow-hidden">
          <Link
            href="/play/offline"
            className="flex items-start gap-4 p-5 hover:bg-game-accent/5 transition-colors group"
          >
            <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-game-accent/15 shrink-0">
              <Smartphone className="h-6 w-6 text-game-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-base">Play Offline</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                All players share one device. Pass it around for each turn.
                No internet required.
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {["3–10 players", "One device", "No sign-in"].map((t) => (
                  <li key={t} className="text-xs bg-muted rounded-full px-2 py-0.5 text-muted-foreground">{t}</li>
                ))}
              </ul>
            </div>
            <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors mt-0.5 shrink-0" />
          </Link>
        </GameCard>

        {/* Online */}
        <GameCard className="p-0 overflow-hidden hover:border-game-accent/50 transition-colors">
          <Link
            href="/play/online"
            className="flex items-start gap-4 p-5 hover:bg-game-accent/5 transition-colors group"
          >
            <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-game-accent/15 shrink-0">
              <Globe className="h-6 w-6 text-game-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-base">Create Online Room</h2>
                <span className="text-xs bg-game-safe/20 text-game-safe rounded-full px-2 py-0.5 font-medium">Online</span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                Play remotely with friends. Each player joins on their own device.
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {["Up to 10 players", "Real-time", "Private rooms"].map((t) => (
                  <li key={t} className="text-xs bg-muted rounded-full px-2 py-0.5 text-muted-foreground">{t}</li>
                ))}
              </ul>
            </div>
            <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors mt-0.5 shrink-0" />
          </Link>
        </GameCard>
      </div>

      <div className="mt-auto text-center">
        <ButtonLink href="/join" variant="ghost" size="sm" className="text-muted-foreground">
          Already have a room code? Join →
        </ButtonLink>
      </div>
    </div>
  );
}
