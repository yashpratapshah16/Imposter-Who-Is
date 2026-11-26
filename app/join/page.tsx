"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { getOrCreateGuestToken } from "@/lib/client/session";
import { getReadableErrorMessage } from "@/lib/client/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NavBack } from "@/components/layout/NavBack";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-dvh">
          <Loader2 className="h-8 w-8 animate-spin text-game-accent" />
        </div>
      }
    >
      <JoinPageInner />
    </Suspense>
  );
}

function JoinPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = (searchParams.get("code") ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  const joinRoomMutation = useMutation(api.rooms.joinRoom);

  const [roomCode, setRoomCode] = useState(initialCode);
  const [nickname, setNickname] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isValid = roomCode.trim().length >= 4 && nickname.trim().length >= 1;

  async function handleJoin(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (isJoining) return;

    const code = roomCode.trim().toUpperCase();
    const trimmedNick = nickname.trim();

    if (!/^[A-Z0-9]{4,6}$/.test(code)) {
      const msg = "Please enter a valid 4–6 character room code.";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    if (trimmedNick.length === 0 || trimmedNick.length > 20) {
      const msg = "Nickname must be between 1 and 20 characters.";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    try {
      setFormError(null);
      setIsJoining(true);
      const sessionToken = getOrCreateGuestToken();
      const res = await joinRoomMutation({
        sessionToken,
        roomCode: code,
        nickname: trimmedNick,
      });

      toast.success(`Joined room ${res.roomCode}!`);
      router.push(`/room/${res.roomCode}`);
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Could not join room. Check the code and try again.");
      setFormError(msg);
      toast.error(msg);
      setIsJoining(false);
    }
  }

  return (
    <div className="flex flex-col min-h-dvh bg-background px-6 py-8 gap-6 max-w-sm mx-auto w-full">
      <NavBack href="/" label="Home" />

      <div className="flex flex-col gap-1 mt-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Join a Room</h1>
        <p className="text-sm text-muted-foreground">Enter the room code shared by the host.</p>
      </div>

      <form
        className="flex flex-col gap-4 mt-2"
        onSubmit={handleJoin}
        aria-label="Join room form"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="room-code" className="text-sm font-medium">
            Room Code
          </label>
          <Input
            id="room-code"
            value={roomCode}
            onChange={(e) => {
              setFormError(null);
              setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
            }}
            placeholder="e.g. XKCD42"
            className="text-center text-xl font-mono tracking-[0.3em] h-14 uppercase font-bold"
            maxLength={6}
            autoComplete="off"
            inputMode="text"
          />
          <p className="text-xs text-muted-foreground">4–6 uppercase letters/numbers</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="nickname" className="text-sm font-medium">
            Your Nickname
          </label>
          <Input
            id="nickname"
            value={nickname}
            onChange={(e) => {
              setFormError(null);
              setNickname(e.target.value.slice(0, 20));
            }}
            placeholder="Enter nickname…"
            className="h-12 font-medium"
            maxLength={20}
            autoComplete="nickname"
          />
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {formError}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl mt-2 disabled:opacity-50"
          disabled={!isValid || isJoining}
        >
          {isJoining ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" /> Joining…
            </span>
          ) : (
            "Join Room"
          )}
        </Button>
      </form>

      <div className="mt-auto text-center">
        <p className="text-sm text-muted-foreground">
          Don&rsquo;t have a code?{" "}
          <Link href="/play/online" className="text-foreground font-medium hover:underline">
            Create a room →
          </Link>
        </p>
      </div>
    </div>
  );
}
