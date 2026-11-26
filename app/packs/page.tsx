"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { getOrCreateGuestToken } from "@/lib/client/session";
import { getReadableErrorMessage } from "@/lib/client/errors";
import { validateWordPair } from "@/lib/game-core/wordPackValidation";
import { NavBack } from "@/components/layout/NavBack";
import { GameCard } from "@/components/game/GameCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Pencil, Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface DraftEntry {
  answer: string;
  hintWord: string;
  aliasesText: string;
}

const EMPTY_ENTRY = (): DraftEntry => ({
  answer: "",
  hintWord: "",
  aliasesText: "",
});

export default function CustomPacksPage() {
  const [sessionToken] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return getOrCreateGuestToken();
    }
    return "";
  });

  const customPacks = useQuery(
    api.wordPacks.listMyCustomPacks,
    sessionToken ? { sessionToken } : "skip",
  );

  const createPack = useMutation(api.wordPacks.createCustomPack);
  const updatePack = useMutation(api.wordPacks.updateCustomPack);
  const deletePack = useMutation(api.wordPacks.deleteCustomPack);

  const [editingId, setEditingId] = useState<Id<"customWordPacks"> | null>(null);
  const [packName, setPackName] = useState("");
  const [packDescription, setPackDescription] = useState("");
  const [entries, setEntries] = useState<DraftEntry[]>([
    EMPTY_ENTRY(),
    EMPTY_ENTRY(),
    EMPTY_ENTRY(),
  ]);
  const [isSaving, setIsSaving] = useState(false);

  function resetForm() {
    setEditingId(null);
    setPackName("");
    setPackDescription("");
    setEntries([EMPTY_ENTRY(), EMPTY_ENTRY(), EMPTY_ENTRY()]);
  }

  function startEdit(pack: NonNullable<typeof customPacks>[number]) {
    setEditingId(pack._id);
    setPackName(pack.name);
    setPackDescription(pack.description ?? "");
    setEntries(
      pack.entries.map((e) => ({
        answer: e.answer,
        hintWord: e.hintWord,
        aliasesText: e.aliases.join(", "),
      })),
    );
  }

  function updateEntry(index: number, patch: Partial<DraftEntry>) {
    setEntries((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }

  function removeEntry(index: number) {
    if (entries.length <= 3) {
      toast.error("A custom pack needs at least 3 word pairs.");
      return;
    }
    setEntries((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (isSaving) return;

    const payloadEntries = entries.map((item) => ({
      answer: item.answer.trim(),
      hintWord: item.hintWord.trim(),
      aliases: item.aliasesText
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
    }));

    try {
      setIsSaving(true);
      const token = sessionToken || getOrCreateGuestToken();
      if (editingId) {
        await updatePack({
          sessionToken: token,
          packId: editingId,
          name: packName,
          description: packDescription || undefined,
          entries: payloadEntries,
        });
        toast.success(`Updated pack "${packName.trim()}"!`);
      } else {
        await createPack({
          sessionToken: token,
          name: packName,
          description: packDescription || undefined,
          entries: payloadEntries,
        });
        toast.success(`Created pack "${packName.trim()}"!`);
      }
      resetForm();
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Failed to save custom pack."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(packId: Id<"customWordPacks">, name: string) {
    try {
      await deletePack({
        sessionToken: sessionToken || getOrCreateGuestToken(),
        packId,
      });
      if (editingId === packId) {
        resetForm();
      }
      toast.success(`Deleted "${name}".`);
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Failed to delete pack."));
    }
  }

  // Track seen answers for real-time duplicate detection
  const seenAnswers = new Set<string>();

  return (
    <div className="flex flex-col min-h-dvh bg-background px-4 py-6 gap-6 max-w-lg mx-auto w-full">
      <div className="flex items-center justify-between">
        <NavBack href="/play/online" label="Create Room" />
        <Link
          href="/play/online"
          className="text-xs font-semibold text-game-accent hover:underline"
        >
          Use in Room →
        </Link>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-game-accent" />
          <h1 className="text-2xl font-extrabold tracking-tight">Custom Word Packs</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Create your own themed word pairs for online rooms. Hints must be 1 word and cannot leak the answer.
        </p>
      </div>

      {/* Saved Custom Packs */}
      {customPacks && customPacks.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Your Saved Packs ({customPacks.length})
          </h2>
          <div className="flex flex-col gap-2">
            {customPacks.map((pack) => (
              <GameCard
                key={pack._id}
                className="flex items-center justify-between p-3.5 gap-3"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-sm truncate">{pack.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {pack.entries.length} word pairs
                    {pack.description ? ` · ${pack.description}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => startEdit(pack)}
                    title="Edit pack"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(pack._id, pack.name)}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    title="Delete pack"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </GameCard>
            ))}
          </div>
        </section>
      )}

      {/* Create / Edit Form */}
      <form onSubmit={handleSave} className="flex flex-col gap-4">
        <GameCard className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-game-accent">
              {editingId ? "Edit Custom Pack" : "Create New Pack"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pack-name" className="text-xs font-semibold text-muted-foreground uppercase">
              Pack Name
            </label>
            <Input
              id="pack-name"
              value={packName}
              onChange={(e) => setPackName(e.target.value.slice(0, 32))}
              placeholder="e.g. College Inside Jokes"
              maxLength={32}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pack-desc" className="text-xs font-semibold text-muted-foreground uppercase">
              Description (Optional)
            </label>
            <Input
              id="pack-desc"
              value={packDescription}
              onChange={(e) => setPackDescription(e.target.value.slice(0, 60))}
              placeholder="e.g. Hostel memories & friends"
              maxLength={60}
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Word Pairs ({entries.length}/50, min 3)
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (entries.length >= 50) return;
                  setEntries((prev) => [...prev, EMPTY_ENTRY()]);
                }}
                disabled={entries.length >= 50}
                className="h-8 text-xs gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Add Pair
              </Button>
            </div>

            {entries.map((entry, idx) => {
              const aliases = entry.aliasesText
                .split(",")
                .map((a) => a.trim())
                .filter(Boolean);
              const showLiveValidation =
                entry.answer.trim().length > 0 || entry.hintWord.trim().length > 0;
              const check = showLiveValidation
                ? validateWordPair(
                    {
                      answer: entry.answer,
                      hintWord: entry.hintWord,
                      aliases,
                    },
                    seenAnswers,
                  )
                : { valid: true };
              if (entry.answer.trim()) {
                seenAnswers.add(entry.answer.trim().replace(/\s+/g, " ").toUpperCase());
              }

              return (
                <div
                  key={idx}
                  className="flex flex-col gap-2 p-3 rounded-xl bg-muted/40 border border-border"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-muted-foreground">
                      Pair #{idx + 1}
                    </span>
                    {entries.length > 3 && (
                      <button
                        type="button"
                        onClick={() => removeEntry(idx)}
                        className="text-xs text-destructive hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={entry.answer}
                      onChange={(e) => updateEntry(idx, { answer: e.target.value })}
                      placeholder="Secret Word (e.g. CHAI)"
                      className="h-10 text-xs font-semibold uppercase"
                    />
                    <Input
                      value={entry.hintWord}
                      onChange={(e) => updateEntry(idx, { hintWord: e.target.value })}
                      placeholder="1-Word Hint (e.g. KETTLE)"
                      className="h-10 text-xs font-semibold uppercase"
                    />
                  </div>
                  <Input
                    value={entry.aliasesText}
                    onChange={(e) => updateEntry(idx, { aliasesText: e.target.value })}
                    placeholder="Optional aliases (comma-separated, e.g. TEA)"
                    className="h-9 text-xs"
                  />
                  {!check.valid && check.error && (
                    <p className="text-[11px] font-medium text-destructive">{check.error}</p>
                  )}
                </div>
              );
            })}
          </div>
        </GameCard>

        <Button
          type="submit"
          size="lg"
          disabled={isSaving || !packName.trim()}
          className="w-full h-14 text-base font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-2xl"
        >
          {isSaving ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" /> Saving Pack…
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Check className="h-5 w-5" />
              {editingId ? "Update Custom Pack" : "Save Custom Pack"}
            </span>
          )}
        </Button>
      </form>
    </div>
  );
}
