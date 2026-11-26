import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { fetchMutation } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { validateWordPackEntries } from "@/lib/game-core/wordPackValidation";

function verifyAdminPassword(provided: string): { ok: boolean; error?: string } {
  const expected = process.env.ADMIN_PACKS_PASSWORD;
  if (!expected) {
    return {
      ok: false,
      error: "ADMIN_PACKS_PASSWORD is not configured on the server (.env.local).",
    };
  }
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, error: "Incorrect admin password." };
  }
  return { ok: true };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: "verify" | "upload";
      password?: string;
      slug?: string;
      name?: string;
      description?: string;
      entries?: Array<{
        answer: string;
        hintWord: string;
        aliases: string[];
        difficulty?: string;
      }>;
    };

    const password = body.password ?? "";
    const auth = verifyAdminPassword(password);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    if (body.action === "verify") {
      return NextResponse.json({ ok: true });
    }

    if (body.action === "upload") {
      const slug = (body.slug ?? "").trim();
      const name = (body.name ?? "").trim();
      const entries = body.entries ?? [];

      if (!slug || !name) {
        return NextResponse.json(
          { error: "Pack name and slug are required." },
          { status: 400 },
        );
      }

      if (entries.length < 3) {
        return NextResponse.json(
          { error: "CSV must contain at least 3 valid word pairs." },
          { status: 400 },
        );
      }

      const validation = validateWordPackEntries(entries);
      if (!validation.valid) {
        const first = validation.errors[0];
        return NextResponse.json(
          { error: `Row #${first.index + 1}: ${first.error}` },
          { status: 400 },
        );
      }

      const result = await fetchMutation(api.wordPacks.bulkUpsertPack, {
        adminSecret: password,
        slug,
        name,
        description: body.description?.trim() || undefined,
        entries,
      });

      return NextResponse.json({ ok: true, result });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to process admin request.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
