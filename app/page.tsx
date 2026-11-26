import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";
import { Smartphone, Globe, BookOpen, Skull } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col flex-1 min-h-dvh bg-background game-gradient">
      {/* Hero */}
      <main className="flex flex-col flex-1 items-center justify-center px-6 py-16 text-center gap-10">
        {/* Logo / Title */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex items-center justify-center h-20 w-20 rounded-2xl bg-game-accent/10 border border-game-accent/30 mb-2">
            <Skull className="h-10 w-10 text-game-accent" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            <span className="text-gradient-gold">Imposter</span>
            <br />
            <span className="text-foreground text-2xl sm:text-3xl font-semibold">Who Is?</span>
          </h1>
          <p className="max-w-xs text-muted-foreground text-sm sm:text-base leading-relaxed">
            A fast social deduction party game for&nbsp;3–10 players.
            <br />
            Find the imposter before they fool everyone.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col w-full max-w-xs gap-3">
          <ButtonLink
            href="/play/offline"
            size="lg"
            className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl shadow-lg shadow-game-accent/20"
          >
            <Smartphone className="mr-2 h-5 w-5" />
            Play Offline
          </ButtonLink>

          <ButtonLink
            href="/play"
            size="lg"
            variant="outline"
            className="w-full h-14 text-base font-semibold rounded-2xl border-border hover:border-game-accent/40 hover:bg-card"
          >
            <Globe className="mr-2 h-5 w-5" />
            Create Online Room
          </ButtonLink>

          <ButtonLink
            href="/join"
            size="lg"
            variant="ghost"
            className="w-full h-14 text-base font-semibold rounded-2xl"
          >
            Join a Room
          </ButtonLink>
        </div>

        {/* Footer link */}
        <Link
          href="/how-to-play"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <BookOpen className="h-4 w-4" />
          How to Play
        </Link>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-muted-foreground/60 flex gap-4 justify-center">
        <Link href="/privacy" className="hover:text-muted-foreground transition-colors">Privacy</Link>
        <Link href="/terms" className="hover:text-muted-foreground transition-colors">Terms</Link>
      </footer>
    </div>
  );
}
