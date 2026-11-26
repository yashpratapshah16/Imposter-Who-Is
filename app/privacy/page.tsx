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
            Online rooms use Convex for real-time state synchronization and
            hosting infrastructure (such as Vercel). When all players leave a
            room, room data, clues, votes, and chat messages are deleted.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-1">Local Storage &amp; Cookies</h2>
          <p>
            We store a random guest session token in your browser&rsquo;s local
            storage and a same-site cookie solely to let you reconnect to an
            active room or access your saved custom word packs.
          </p>
        </section>
      </div>

      <div className="flex gap-4 mt-auto text-xs text-muted-foreground/60">
        <Link href="/terms" className="hover:text-muted-foreground transition-colors">Terms of Service</Link>
        <Link href="/" className="hover:text-muted-foreground transition-colors">Home</Link>
      </div>
    </div>
  );
}
