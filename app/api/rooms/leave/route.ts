import { NextResponse } from "next/server";
import { fetchMutation } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export async function POST(req: Request) {
  try {
    const raw = await req.text();
    if (!raw) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const body = JSON.parse(raw) as {
      roomId?: string;
      sessionToken?: string;
    };

    if (!body.roomId || !body.sessionToken) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await fetchMutation(api.rooms.markDisconnected, {
      roomId: body.roomId as Id<"rooms">,
      sessionToken: body.sessionToken,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
