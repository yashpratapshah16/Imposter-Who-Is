import Link from "next/link";
import { NavBack } from "@/components/layout/NavBack";

export default function PrivacyPage() {
  return (
    <div className="flex flex-col min-h-dvh bg-background px-6 py-8 gap-6 max-w-lg mx-auto w-full">
      <NavBack href="/" label="Home" />

      <div className="flex flex-col gap-1 mt-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Privacy Policy</h1>
        <p className="text-xs text-muted-foreground">Last updated: November 2026</p>
      </div>

      <div className="flex flex-col gap-4 text-sm text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-base font-bold text-foreground mb-1">Data We Collect</h2>
          <p>
            Imposter: Who Is? collects minimal data. For offline play, no data
            leaves your device. For online play, we store anonymous session
            tokens, room codes (temporary), and player nicknames (temporary,
            deleted when the room closes).
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-1">No Account Required</h2>
          <p>
            We do not require email addresses, phone numbers, or any personal
            identification. Guest sessions expire automatically.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-1">Third-Party Services</h2>
          <p>
            Online rooms use Convex (backend) and optionally LiveKit (audio/video).
            Consult their respective privacy policies for details.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-1">Contact</h2>
          <p>
            For privacy questions, contact the developer via the{" "}
            <Link href="/" className="text-foreground underline underline-offset-2">
              project repository
            </Link>
            .
          </p>
        </section>
      </div>

      <p className="text-xs text-muted-foreground/60 mt-auto">
        This is a placeholder privacy policy. A full policy will be provided before public launch.
      </p>
    </div>
  );
}
