"use client";

import { useOfflineGame } from "@/lib/offline/engine";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export function DiscussionView() {
  const { state, advanceToVoting } = useOfflineGame();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Discussion Phase
        </span>
        <h1 className="text-2xl font-extrabold">Discuss the Clues!</h1>
        <p className="text-sm text-muted-foreground">
          Talk openly. Whose clue was too vague, suspicious, or off?
        </p>
      </div>

      {/* Clues Summary */}
      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          Round Clues
        </h2>
        <div className="grid grid-cols-1 gap-2">
          {state.clues.map((c, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3.5 rounded-xl bg-card border border-border"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-mono">#{i + 1}</span>
                <span className="font-semibold text-sm">{c.playerName}</span>
              </div>
              <span className="text-sm font-black uppercase tracking-wider text-game-accent px-2.5 py-1 rounded-lg bg-game-accent/10 border border-game-accent/30">
                {c.clue}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-auto pt-6">
        <Button
          onClick={advanceToVoting}
          size="lg"
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          Start Voting <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
