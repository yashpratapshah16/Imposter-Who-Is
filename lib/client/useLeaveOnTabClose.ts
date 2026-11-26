"use client";

import { useEffect } from "react";

interface UseLeaveOnTabCloseOptions {
  roomId?: string;
  sessionToken: string;
  enabled: boolean;
}

/**
 * Prompts the user with the browser's native leave confirmation when closing/reloading
 * the tab, and sends a reliable keepalive beacon to /api/rooms/leave on pagehide.
 * Does NOT fire on Next.js client-side route transitions (e.g. lobby -> game).
 */
export function useLeaveOnTabClose({
  roomId,
  sessionToken,
  enabled,
}: UseLeaveOnTabCloseOptions) {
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
