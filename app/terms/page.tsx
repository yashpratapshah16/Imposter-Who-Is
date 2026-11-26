import Link from "next/link";
import { NavBack } from "@/components/layout/NavBack";

export default function TermsPage() {
  return (
    <div className="flex flex-col min-h-dvh bg-background px-6 py-8 gap-6 max-w-lg mx-auto w-full">
      <NavBack href="/" label="Home" />

      <div className="flex flex-col gap-1 mt-2">
        <h1 className="text-2xl font-extrabold tracking-tight">Terms of Service</h1>
        <p className="text-xs text-muted-foreground">Last updated: November 2026</p>
      </div>

      <div className="flex flex-col gap-4 text-sm text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-base font-bold text-foreground mb-1">Use of Service</h2>
          <p>
            Imposter: Who Is? is provided for personal, non-commercial entertainment.
            You may not use this service for any unlawful purpose or in any way that
            could damage, disable, or impair the service.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-1">User Conduct</h2>
          <p>
            Players are responsible for the content of their nicknames and clues.
            Offensive, hateful, or inappropriate content is not permitted. Rooms
            are private — share room codes only with people you trust.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-1">Disclaimer</h2>
          <p>
            This service is provided &ldquo;as is&rdquo; without warranty of any kind. We are
            not liable for any damages arising from use of this service. Online
            rooms and game state are ephemeral and may be lost without notice.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-foreground mb-1">Changes</h2>
          <p>
            These terms may be updated at any time. Continued use of the service
            after changes constitutes acceptance of the new terms.
          </p>
        </section>
      </div>

      <div className="flex gap-4 mt-auto text-xs text-muted-foreground/60">
        <Link href="/privacy" className="hover:text-muted-foreground transition-colors">Privacy Policy</Link>
        <Link href="/" className="hover:text-muted-foreground transition-colors">Home</Link>
      </div>

      <p className="text-xs text-muted-foreground/60">
        This is a placeholder terms of service. Full terms will be provided before public launch.
      </p>
    </div>
  );
}
