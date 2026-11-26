"use client";

import { useState } from "react";
import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";
import { FlipRoleCard } from "@/components/game/FlipRoleCard";
import { EyeOff, Award, ArrowRight } from "lucide-react";

export function RoleRevealView() {
  const { state, revealRole, advanceToClueRound } = useOfflineGame();
  const [revealIndex, setRevealIndex] = useState(0);
  const [isHoldingRole, setIsHoldingRole] = useState(false);
  const [hasPeekedRole, setHasPeekedRole] = useState(false);
  const [isReadyToView, setIsReadyToView] = useState(false);

  const players = state.players;
  const currentId = state.turnOrder[revealIndex] ?? players[revealIndex]?.id;
  const currentPlayer = players.find((p) => p.id === currentId);

  const allRevealed = revealIndex >= players.length;

  if (allRevealed) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6 text-center my-auto">
        <div className="w-16 h-16 rounded-2xl bg-game-safe/20 flex items-center justify-center text-game-safe">
          <Award className="h-8 w-8" />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-extrabold">Everyone is Ready!</h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            All players have checked their secret cards. Next, each player will say exactly ONE word clue.
          </p>
        </div>
        <Button
          size="lg"
          onClick={advanceToClueRound}
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          Start Clue Round <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </div>
    );
  }

  // Privacy barrier between players
  if (!isReadyToView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6 text-center my-auto">
        <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Step {revealIndex + 1} of {players.length}
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-base text-muted-foreground">Pass the device to</p>
          <h2 className="text-3xl font-black text-game-accent">
            {currentPlayer?.name}
          </h2>
        </div>
        <p className="text-xs text-muted-foreground max-w-xs">
          Make sure no one else is peeking at the screen before tapping ready.
        </p>
        <Button
          size="lg"
          onClick={() => setIsReadyToView(true)}
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          I am {currentPlayer?.name}, Ready
        </Button>
      </div>
    );
  }

  // Card view for currentPlayer
  const isImposter = currentPlayer?.role === "imposter";

  function handleNextPlayer() {
    if (currentPlayer) {
      revealRole(currentPlayer.id);
    }
    setIsHoldingRole(false);
    setHasPeekedRole(false);
    setIsReadyToView(false);
    setRevealIndex((i) => i + 1);
  }

  return (
    <div className="flex flex-col min-h-[80vh] justify-between gap-6 my-auto">
      <div className="flex justify-between items-center text-xs font-semibold tracking-widest uppercase text-muted-foreground">
        <span>Player: {currentPlayer?.name}</span>
        <span>{revealIndex + 1} / {players.length}</span>
      </div>

      <div className="flex flex-col items-center gap-5 my-auto">
        <FlipRoleCard
          key={currentId}
          isHolding={isHoldingRole}
          hasPeeked={hasPeekedRole}
          role={isImposter ? "imposter" : "normal"}
          secretWord={currentPlayer?.secretWord}
          imposterHint={currentPlayer?.imposterHint}
          unpeekedSubtitle="Keep it hidden from others!"
          onHoldStart={() => {
            setIsHoldingRole(true);
            setHasPeekedRole(true);
          }}
          onHoldEnd={() => setIsHoldingRole(false)}
        />
      </div>

      <div className="flex flex-col gap-3">
        {hasPeekedRole && !isHoldingRole && (
          <Button
            size="lg"
            onClick={handleNextPlayer}
            className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
          >
            <EyeOff className="mr-2 h-5 w-5" /> Proceed &amp; Pass Device
          </Button>
        )}
      </div>
    </div>
  );
}
