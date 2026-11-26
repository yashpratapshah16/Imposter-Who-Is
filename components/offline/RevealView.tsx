"use client";

import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";
import { GameCard } from "@/components/game/GameCard";
import { ShieldAlert, ArrowRight } from "lucide-react";

export function RevealView() {
  const { state, advanceToImposterGuess, advanceToResults } = useOfflineGame();

  const eliminated = state.players.find((p) => p.id === state.eliminatedPlayerId);
  const isImposter = eliminated?.role === "imposter";

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6 text-center my-auto">
      <div
        className={`w-20 h-20 rounded-3xl flex items-center justify-center ${
          isImposter
            ? "bg-game-imposter/20 text-game-imposter"
            : "bg-game-warning/20 text-game-warning"
        }`}
      >
        <ShieldAlert className="h-10 w-10" />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Vote Outcome
        </span>
        <h1 className="text-3xl font-black">
          {eliminated?.name} was Eliminated!
        </h1>
        <p className="text-sm text-muted-foreground">
          The majority voted against {eliminated?.name}.
        </p>
      </div>

      <GameCard className="w-full p-4 flex flex-col items-center gap-2">
        <span className="text-xs text-muted-foreground uppercase tracking-widest">
          Their Real Identity
        </span>
        <span
          className={`text-xl font-black uppercase ${
            isImposter ? "text-game-imposter" : "text-game-safe"
          }`}
        >
          {isImposter ? "🚨 THE IMPOSTER" : "🛡️ NORMAL PLAYER"}
        </span>
      </GameCard>

      <div className="w-full flex flex-col gap-3 mt-4">
        {isImposter ? (
          <Button
            size="lg"
            onClick={advanceToImposterGuess}
            className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
          >
            Imposter&rsquo;s Last Chance to Guess <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={() => advanceToResults(null)}
            className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
          >
            See Final Results <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  );
}
