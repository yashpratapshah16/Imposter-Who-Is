"use client";

import Link from "next/link";
import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";
import { GameCard } from "@/components/game/GameCard";
import { Trophy, RefreshCw } from "lucide-react";

export function ResultsView() {
  const { state, playAgain, reset } = useOfflineGame();
  const result = state.result;

  if (!result) return null;

  const imposter = state.players.find((p) => p.id === result.imposterId);

  let outcomeTitle = "Round Ended";
  let outcomeSubtitle = "";
  let outcomeBadge = "text-foreground";

  switch (result.outcome) {
    case "players-win":
      outcomeTitle = "Players Win!";
      outcomeSubtitle = "The imposter was caught and failed to guess the secret word.";
      outcomeBadge = "text-game-safe";
      break;
    case "imposters-win-guess":
      outcomeTitle = "Imposter Steals Victory!";
      outcomeSubtitle = `${imposter?.name} correctly guessed "${result.secretWord}"!`;
      outcomeBadge = "text-game-imposter";
      break;
    case "imposters-win-vote":
      outcomeTitle = "Imposter Evaded Capture!";
      outcomeSubtitle = "A normal player was eliminated instead of the imposter.";
      outcomeBadge = "text-game-imposter";
      break;
    case "imposters-win-double-tie":
      outcomeTitle = "Persistent Tie — Imposter Wins!";
      outcomeSubtitle = "The group could not decide on who to eliminate.";
      outcomeBadge = "text-game-warning";
      break;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header Banner */}
      <div className="flex flex-col items-center text-center gap-2 pt-2">
        <Trophy className={`h-12 w-12 ${outcomeBadge}`} />
        <h1 className={`text-3xl font-black ${outcomeBadge}`}>{outcomeTitle}</h1>
        <p className="text-sm text-muted-foreground max-w-xs">{outcomeSubtitle}</p>
      </div>

      {/* Secret Word & Hint Reveal */}
      <GameCard className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase">
            Secret Word
          </span>
          <span className="text-lg font-black text-game-accent">
            {result.secretWord}
          </span>
        </div>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase">
            Imposter&rsquo;s Hint
          </span>
          <span className="text-base font-bold text-game-warning">
            {result.hintWord}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground uppercase">
            The Imposter Was
          </span>
          <span className="text-base font-bold text-game-imposter">
            {imposter?.name}
          </span>
        </div>
      </GameCard>

      {/* Scoreboard */}
      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Scoreboard (Round {state.roundNumber})
        </h2>
        <div className="flex flex-col gap-2">
          {state.players
            .slice()
            .sort((a, b) => b.score - a.score)
            .map((player) => {
              const delta = result.scoreDeltas[player.id] ?? 0;
              const isPlayerImposter = player.role === "imposter";

              return (
                <div
                  key={player.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-card border border-border"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{player.name}</span>
                    {isPlayerImposter && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-game-imposter/15 text-game-imposter">
                        IMPOSTER
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-game-safe">
                      +{delta}
                    </span>
                    <span className="text-base font-black w-8 text-right">
                      {player.score}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* Action Buttons */}
      <div className="flex flex-col gap-3 pt-4">
        <Button
          onClick={playAgain}
          size="lg"
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          <RefreshCw className="mr-2 h-5 w-5" /> Play Next Round
        </Button>
        <Link
          href="/"
          onClick={reset}
          className="w-full text-center text-sm font-semibold text-muted-foreground hover:text-foreground py-2"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
