"use client";

import { useEffect } from "react";
import { Eye, ShieldAlert, Award } from "lucide-react";
import { GameCard } from "@/components/game/GameCard";

interface FlipRoleCardProps {
  isHolding: boolean;
  hasPeeked: boolean;
  role: "imposter" | "normal";
  secretWord?: string;
  imposterHint?: string;
  unpeekedSubtitle?: string;
  onHoldStart: () => void;
  onHoldEnd: () => void;
}

export function FlipRoleCard({
  isHolding,
  hasPeeked,
  role,
  secretWord,
  imposterHint,
  unpeekedSubtitle = "Keep it hidden!",
  onHoldStart,
  onHoldEnd,
}: FlipRoleCardProps) {
  // Ensure card flips back even if pointer is released outside card bounds
  useEffect(() => {
    if (!isHolding) return;
    window.addEventListener("pointerup", onHoldEnd);
    window.addEventListener("pointercancel", onHoldEnd);
    return () => {
      window.removeEventListener("pointerup", onHoldEnd);
      window.removeEventListener("pointercancel", onHoldEnd);
    };
  }, [isHolding, onHoldEnd]);

  return (
    <div
      className="w-full max-w-xs h-72 select-none touch-none cursor-pointer [perspective:1000px]"
      onPointerDown={onHoldStart}
      onPointerUp={onHoldEnd}
      onPointerCancel={onHoldEnd}
      onPointerLeave={onHoldEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className={`relative w-full h-full transition-transform duration-500 ease-out [transform-style:preserve-3d] ${
          isHolding ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {/* Front Face (Hidden) */}
        <div className="absolute inset-0 [backface-visibility:hidden]">
          <GameCard className="w-full h-full flex flex-col items-center justify-center gap-4 hover:border-game-accent transition-colors text-center border-dashed">
            <Eye className="h-10 w-10 text-game-accent animate-pulse" />
            <div className="flex flex-col gap-1">
              <p className="font-bold text-lg">Hold to Reveal Your Role</p>
              <p className="text-xs text-muted-foreground">
                {hasPeeked ? "Hold again anytime to check your word" : unpeekedSubtitle}
              </p>
            </div>
          </GameCard>
        </div>

        {/* Back Face (Revealed) */}
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <GameCard className="w-full h-full flex flex-col items-center justify-center gap-3.5 text-center border-2 border-game-accent bg-card">
            {role === "imposter" ? (
              <>
                <div className="w-12 h-12 rounded-xl bg-game-imposter/20 flex items-center justify-center text-game-imposter">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-black tracking-widest uppercase text-game-imposter">
                    You are the
                  </span>
                  <h3 className="text-2xl font-black text-game-imposter">IMPOSTER</h3>
                </div>
                <div className="p-3 bg-muted rounded-xl w-full">
                  <p className="text-xs text-muted-foreground mb-1">Your Single Hint Word:</p>
                  <p className="text-xl font-extrabold tracking-wider text-game-warning">
                    {imposterHint}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Release to hide! Blend in with this hint.
                </p>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-xl bg-game-safe/20 flex items-center justify-center text-game-safe">
                  <Award className="h-6 w-6" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-black tracking-widest uppercase text-game-safe">
                    You are a
                  </span>
                  <h3 className="text-2xl font-black text-game-safe">NORMAL PLAYER</h3>
                </div>
                <div className="p-3 bg-muted rounded-xl w-full">
                  <p className="text-xs text-muted-foreground mb-1">Secret Word:</p>
                  <p className="text-xl font-extrabold tracking-wider text-game-accent">
                    {secretWord}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Release to hide! Give a one-word clue.
                </p>
              </>
            )}
          </GameCard>
        </div>
      </div>
    </div>
  );
}
