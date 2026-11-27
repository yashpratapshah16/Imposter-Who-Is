"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { getReadableErrorMessage } from "@/lib/client/errors";
import { GameCard } from "@/components/game/GameCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";

interface RoomChatProps {
  roomId: Id<"rooms">;
  sessionToken: string;
  title?: string;
  className?: string;
}

export function RoomChat({
  roomId,
  sessionToken,
  title = "Live Room Chat",
  className,
}: RoomChatProps) {
  const messages = useQuery(api.chat.getMessages, { roomId });
  const sendChatMessage = useMutation(api.chat.sendMessage);
  const [chatInput, setChatInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages?.length]);

  async function handleSendChat() {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    try {
      await sendChatMessage({
        roomId,
        sessionToken,
        message: trimmed,
      });
      setChatInput("");
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Could not send message."));
    }
  }

  return (
    <GameCard className={`flex flex-col gap-3 p-3 ${className ?? ""}`}>
      <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase">
        <MessageSquare className="h-4 w-4" /> {title}
      </div>
      <div
        ref={scrollRef}
        className="h-32 overflow-y-auto flex flex-col gap-1.5 p-2 bg-muted/40 rounded-xl text-xs"
      >
        {messages && messages.length > 0 ? (
          messages.map((m) => (
            <div
              key={m._id}
              className={`flex gap-1.5 ${m.isSystem ? "text-game-warning font-semibold" : ""}`}
            >
              <span
                className={
                  m.isSystem ? "text-game-warning font-bold" : "font-bold text-foreground"
                }
              >
                {m.senderName}:
              </span>
              <span className={m.isSystem ? "text-game-warning" : "text-muted-foreground"}>
                {m.message}
              </span>
            </div>
          ))
        ) : (
          <span className="text-muted-foreground text-center my-auto">
            Type below to chat with players…
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
          placeholder="Say something…"
          className="h-10 text-xs"
          maxLength={150}
        />
        <Button
          type="button"
          size="icon"
          onClick={handleSendChat}
          disabled={!chatInput.trim()}
          className="h-10 w-10 shrink-0"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </GameCard>
  );
}
