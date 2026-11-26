"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { OfflineGameProvider, useOfflineGame } from "@/lib/offline/engine";
import { LobbyView } from "@/components/offline/LobbyView";
import { RoleRevealView } from "@/components/offline/RoleRevealView";
import { ClueRoundView } from "@/components/offline/ClueRoundView";
import { DiscussionView } from "@/components/offline/DiscussionView";
import { VotingView } from "@/components/offline/VotingView";
import { RevealView } from "@/components/offline/RevealView";
import { ImposterGuessView } from "@/components/offline/ImposterGuessView";
import { ResultsView } from "@/components/offline/ResultsView";

function OfflineGameView() {
  const { state, clearMessage } = useOfflineGame();

  // Show system messages as auto-dismissing toast notifications
  useEffect(() => {
    if (state.systemMessage) {
      toast.warning(state.systemMessage, {
        duration: 3500,
        onAutoClose: clearMessage,
        onDismiss: clearMessage,
      });
    }
  }, [state.systemMessage, clearMessage]);

  return (
    <div className="flex flex-col min-h-dvh bg-background px-4 py-6 gap-5 max-w-lg mx-auto w-full">
      {state.phase === "lobby" && <LobbyView />}
      {state.phase === "role-reveal" && <RoleRevealView />}
      {state.phase === "clue-round" && <ClueRoundView />}
      {state.phase === "discussion" && <DiscussionView />}
      {state.phase === "voting" && <VotingView />}
      {state.phase === "reveal" && <RevealView />}
      {state.phase === "imposter-guess" && <ImposterGuessView />}
      {state.phase === "results" && <ResultsView />}
    </div>
  );
}

export default function OfflinePlayPage() {
  return (
    <OfflineGameProvider>
      <OfflineGameView />
    </OfflineGameProvider>
  );
}
