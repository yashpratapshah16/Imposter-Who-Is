"use client";

import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

interface UseLeaveOnTabCloseOptions {
  roomId?: string;
  sessionToken: string;
  enabled: boolean;
}

/**
 * - Warns the user before closing/refreshing the tab (`beforeunload`).
 * - Sends a beacon on `pagehide` to mark the player disconnected with an 8s grace period.
 * - Immediately calls `reconnectPlayer` on mount/return so page refreshes keep the player
 *   in the room, while actual tab closes remove them after the grace period.
 */
export function useLeaveOnTabClose({
  roomId,
  sessionToken,
  enabled,
}: UseLeaveOnTabCloseOptions) {
  const reconnectPlayer = useMutation(api.rooms.reconnectPlayer);

  // Cancel any pending disconnect-leave if the page was refreshed
  useEffect(() => {
    if (!enabled || !roomId || !sessionToken) return;
    reconnectPlayer({
      roomId: roomId as Id<"rooms">,
      sessionToken,
    }).catch(() => {});
  }, [enabled, roomId, sessionToken, reconnectPlayer]);

  useEffect(() => {
    if (!enabled || !roomId || !sessionToken) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const handlePageHide = () => {
      const payload = JSON.stringify({ roomId, sessionToken });
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/rooms/leave", blob);
      } else {
        fetch("/api/rooms/leave", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [enabled, roomId, sessionToken]);
}
