import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";
import { NavBack } from "@/components/layout/NavBack";
import { GameCard } from "@/components/game/GameCard";
import { Skull, Shield, MessageSquare, Vote, Eye } from "lucide-react";

const PHASES = [
  {
    icon: Eye,
    title: "1. Role Reveal",
    color: "accent" as const,
    description:
      "Each player secretly views their role. Normal players see the secret word. The imposter sees a simple hint word instead.",
    example: 'Normal: "ROTI" · Imposter: "ROUND"',
  },
  {
    icon: MessageSquare,
    title: "2. Give Clues",
    color: "default" as const,
    description:
      "Going around the circle, each player says ONE word as a clue related to the secret word. You cannot say the secret word itself.",
    example: 'Players say: "Round", "Soft", "Indian", "Wheat"…',
  },
  {
    icon: MessageSquare,
    title: "3. Discussion",
    color: "default" as const,
    description:
      "Everyone discusses who they think the imposter is based on the clues. The imposter tries to blend in.",
    example: "Talk, argue, and reason. Time limit is optional.",
  },
  {
    icon: Vote,
    title: "4. Vote",
    color: "default" as const,
    description:
      "Each player votes for who they think is the imposter. The player with the most votes is eliminated.",
    example: "Majority rules. Ties can be re-voted or resolved by host.",
  },
  {
    icon: Skull,
    title: "5. Imposter's Last Chance",
    color: "imposter" as const,
    description:
      "If the imposter is eliminated, they get ONE chance to guess the secret word. A correct guess means the imposter still wins!",
    example: 'Imposter guesses: "ROTI" → correct → Imposter wins!',
  },
  {
    icon: Shield,
    title: "6. Results",
    color: "safe" as const,
    description:
      "Roles are revealed. Normal players win if the imposter is caught AND fails to guess the word. The imposter wins if they escape the vote or guess correctly.",
    example: "",
  },
];

export default function HowToPlayPage() {
  return (
    <div className="flex flex-col min-h-dvh bg-background px-4 py-6 gap-6 max-w-lg mx-auto w-full">
      <NavBack href="/" label="Home" />

      <div className="flex flex-col gap-1 mt-2">
        <h1 className="text-2xl font-extrabold tracking-tight">How to Play</h1>
        <p className="text-sm text-muted-foreground">
          Imposter: Who Is? is a social deduction party game for 3–10 players.
        </p>
      </div>

      {/* Roles */}
      <section>
        <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-3">Roles</h2>
        <div className="flex flex-col gap-3">
          <GameCard variant="accent" className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-game-accent shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Normal Player</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                You know the secret word. Give clues to prove you&rsquo;re not the imposter,
                but don&rsquo;t make it too obvious so the imposter can copy you.
              </p>
            </div>
          </GameCard>
          <GameCard variant="imposter" className="flex items-start gap-3">
            <Skull className="h-5 w-5 text-game-imposter shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Imposter</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                You only get a vague hint word. Listen to everyone&rsquo;s clues, blend in,
                and avoid getting voted out. If caught, guess the secret word to still win!
              </p>
            </div>
          </GameCard>
        </div>
      </section>

      {/* Phases */}
      <section>
        <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-3">Game Phases</h2>
        <div className="flex flex-col gap-3">
          {PHASES.map(({ icon: Icon, title, color, description, example }) => (
            <GameCard key={title} variant={color} className="flex items-start gap-3">
              <Icon className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">{title}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
                {example && (
                  <p className="text-xs text-muted-foreground/70 italic mt-1">{example}</p>
                )}
              </div>
            </GameCard>
          ))}
        </div>
      </section>

      {/* Tips */}
      <section>
        <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-3">Tips</h2>
        <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
          {[
            "Normal players: Don't give too obvious a clue — the imposter might just copy you.",
            "Imposters: Listen carefully in earlier rounds before giving your clue.",
            "If a clue seems too generic or unrelated, that player might be the imposter.",
            "For offline play, make sure the screen isn't visible to others when revealing your role.",
            "Offline game: Pass the device face-down between role reveals.",
          ].map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="text-game-accent mt-0.5">→</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex gap-3 mt-auto pt-4">
        <ButtonLink
          href="/play/offline"
          className="flex-1 bg-game-accent text-game-accent-fg hover:bg-game-accent/90 font-bold rounded-2xl h-12"
        >
          Play Offline
        </ButtonLink>
        <ButtonLink
          href="/"
          variant="outline"
          className="flex-1 rounded-2xl h-12"
        >
          Home
        </ButtonLink>
      </div>

      {/* suppress unused import */}
      <span className="hidden">{String(Link)}</span>
    </div>
  );
}
