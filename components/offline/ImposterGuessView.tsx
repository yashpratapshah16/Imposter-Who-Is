"use client";

import { useState } from "react";
import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GameCard } from "@/components/game/GameCard";

export function ImposterGuessView() {
  const { state, advanceToResults } = useOfflineGame();
  const [guess, setGuess] = useState("");

  const imposter = state.players.find((p) => p.role === "imposter");

  function handleGuess() {
    advanceToResults(guess.trim() || null);
  }

  return (
    <div className="flex flex-col min-h-[75vh] justify-between gap-6 my-auto">
      <div className="flex flex-col gap-1 text-center">
        <span className="text-xs font-semibold tracking-widest uppercase text-game-imposter">
          Final Chance
        </span>
        <h1 className="text-2xl font-black">{imposter?.name}, Guess the Word!</h1>
        <p className="text-sm text-muted-foreground">
          If you correctly guess the secret word, you steal the win!
        </p>
      </div>

      <GameCard className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-muted-foreground">
            Secret Word Guess
          </label>
          <Input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleGuess()}
            placeholder="Type your guess…"
            className="text-base h-12 uppercase"
            autoFocus
          />
        </div>

        <Button
          onClick={handleGuess}
          disabled={!guess.trim()}
          size="lg"
          className="w-full h-12 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-xl"
        >
          Submit Guess
        </Button>
      </GameCard>

      <div className="flex justify-center">
        <button
          onClick={() => advanceToResults(null)}
          className="text-xs text-muted-foreground hover:text-foreground underline transition-colors"
        >
          I don&rsquo;t know the word (Forfeit guess)
        </button>
      </div>
    </div>
  );
}
