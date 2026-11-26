"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CSV_TEMPLATE_CONTENT, parseWordPackCsv, type ParsedCsvWordRow } from "@/lib/words/csvParser";
import { validateWordPackEntries } from "@/lib/game-core/wordPackValidation";
import { getReadableErrorMessage } from "@/lib/client/errors";
import { GameCard } from "@/components/game/GameCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, Download, Upload, CheckCircle2, AlertTriangle, Loader2, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export default function AdminWordPacksPage() {
  const [password, setPassword] = useState("");
  const [unlockedPassword, setUnlockedPassword] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [packName, setPackName] = useState("");
  const [packSlug, setPackSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState("");

  const [parsedRows, setParsedRows] = useState<ParsedCsvWordRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [validationErrors, setValidationErrors] = useState<Array<{ index: number; error: string }>>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const uploadedPacks = useQuery(
    api.wordPacks.listUploadedPacks,
    unlockedPassword ? {} : "skip",
  );

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!password || isVerifying) return;
    try {
      setAuthError(null);
      setIsVerifying(true);
      const res = await fetch("/api/admin/word-packs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        const msg = data.error ?? "Invalid password.";
        setAuthError(msg);
        toast.error(msg);
        return;
      }
      setUnlockedPassword(password);
      toast.success("Admin access unlocked.");
    } catch (err: unknown) {
      const msg = getReadableErrorMessage(err, "Failed to verify password.");
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setIsVerifying(false);
    }
  }

  function handleDownloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE_CONTENT], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "imposter-word-pack-template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Downloaded CSV template!");
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const text = await file.text();
    const { rows, parseErrors: pErrors } = parseWordPackCsv(text);
    const validation = validateWordPackEntries(rows);

    setParsedRows(rows);
    setParseErrors(pErrors);
    setValidationErrors(validation.errors);

    if (pErrors.length === 0 && validation.valid && rows.length > 0) {
      toast.success(`Parsed ${rows.length} valid word pairs!`);
    } else {
      toast.warning("CSV parsed with validation issues — review below before uploading.");
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!unlockedPassword || isUploading) return;
    if (parseErrors.length > 0 || validationErrors.length > 0 || parsedRows.length < 3) {
      toast.error("Please fix CSV errors and include at least 3 word pairs.");
      return;
    }

    try {
      setIsUploading(true);
      const res = await fetch("/api/admin/word-packs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upload",
          password: unlockedPassword,
          name: packName.trim(),
          slug: packSlug.trim(),
          description: description.trim() || undefined,
          entries: parsedRows.map((r) => ({
            answer: r.answer,
            hintWord: r.hintWord,
            aliases: r.aliases,
            difficulty: r.difficulty,
          })),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        result?: { count: number; updated: boolean; slug: string };
      };
      if (!res.ok || !data.ok) {
        toast.error(getReadableErrorMessage(new Error(data.error ?? "Upload failed.")));
        return;
      }

      toast.success(
        `${data.result?.updated ? "Updated" : "Uploaded"} "${packName.trim()}" (${data.result?.count} words)!`,
      );
      setPackName("");
      setPackSlug("");
      setSlugEdited(false);
      setDescription("");
      setParsedRows([]);
      setParseErrors([]);
      setValidationErrors([]);
      setFileName(null);
    } catch (err: unknown) {
      toast.error(getReadableErrorMessage(err, "Upload failed."));
    } finally {
      setIsUploading(false);
    }
  }

  if (!unlockedPassword) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh bg-background px-6 py-8">
        <GameCard className="w-full max-w-sm flex flex-col gap-5 p-6">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-12 h-12 rounded-2xl bg-game-accent/15 text-game-accent flex items-center justify-center">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-black">Admin Word Pack Upload</h1>
            <p className="text-xs text-muted-foreground">
              Restricted page. Enter the admin password to manage bulk word packs.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="flex flex-col gap-3">
            <Input
              type="password"
              value={password}
              onChange={(e) => {
                setAuthError(null);
                setPassword(e.target.value);
              }}
              placeholder="Enter admin password…"
              className="h-12"
              autoFocus
            />
            {authError && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {authError}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              disabled={!password || isVerifying}
              className="w-full h-12 font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-xl"
            >
              {isVerifying ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
                </span>
              ) : (
                "Unlock"
              )}
            </Button>
          </form>
        </GameCard>
      </div>
    );
  }

  const hasIssues = parseErrors.length > 0 || validationErrors.length > 0;
  const canUpload =
    packName.trim().length > 0 &&
    packSlug.trim().length > 0 &&
    parsedRows.length >= 3 &&
    !hasIssues &&
    !isUploading;

  return (
    <div className="flex flex-col min-h-dvh bg-background px-4 py-8 gap-6 max-w-2xl mx-auto w-full">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-widest uppercase text-game-accent">
            Admin Console
          </span>
          <h1 className="text-2xl font-black tracking-tight">Bulk Word Pack Upload</h1>
          <p className="text-xs text-muted-foreground">
            Upload CSV word packs directly into Convex. Not linked or visible to regular players.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleDownloadTemplate}
          className="gap-2 shrink-0"
        >
          <Download className="h-4 w-4" />
          CSV Template
        </Button>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="flex flex-col gap-4">
        <GameCard className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="admin-pack-name" className="text-xs font-semibold text-muted-foreground uppercase">
                Pack Name
              </label>
              <Input
                id="admin-pack-name"
                value={packName}
                onChange={(e) => {
                  const val = e.target.value.slice(0, 40);
                  setPackName(val);
                  if (!slugEdited) {
                    setPackSlug(slugify(val));
                  }
                }}
                placeholder="e.g. Bollywood 90s"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="admin-pack-slug" className="text-xs font-semibold text-muted-foreground uppercase">
                Pack Slug (ID)
              </label>
              <Input
                id="admin-pack-slug"
                value={packSlug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setPackSlug(slugify(e.target.value));
                }}
                placeholder="e.g. bollywood-90s"
                className="font-mono text-xs"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-pack-desc" className="text-xs font-semibold text-muted-foreground uppercase">
              Description (Optional)
            </label>
            <Input
              id="admin-pack-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 80))}
              placeholder="e.g. Classic 90s movies, actors, and songs"
            />
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-border">
            <label htmlFor="csv-file" className="text-xs font-semibold text-muted-foreground uppercase">
              Upload CSV File (answer, hintWord, aliases, difficulty)
            </label>
            <label
              htmlFor="csv-file"
              className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-border hover:border-game-accent/60 bg-muted/20 cursor-pointer transition-colors text-center"
            >
              <FileSpreadsheet className="h-8 w-8 text-game-accent" />
              <span className="text-sm font-semibold">
                {fileName ? fileName : "Click to select a .csv file"}
              </span>
              <span className="text-xs text-muted-foreground">
                Minimum 3 pairs, maximum 500 pairs per upload
              </span>
              <input
                id="csv-file"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {/* Errors */}
          {hasIssues && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 flex flex-col gap-1.5 text-xs text-destructive">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Validation Issues Found
              </div>
              {parseErrors.map((err, i) => (
                <p key={`p-${i}`}>{err}</p>
              ))}
              {validationErrors.slice(0, 8).map((err, i) => (
                <p key={`v-${i}`}>
                  Row #{err.index + 1}: {err.error}
                </p>
              ))}
              {validationErrors.length > 8 && (
                <p>…and {validationErrors.length - 8} more errors.</p>
              )}
            </div>
          )}

          {/* Preview */}
          {parsedRows.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground uppercase">
                  Preview ({parsedRows.length} rows parsed)
                </span>
                {!hasIssues && (
                  <span className="inline-flex items-center gap-1 text-game-safe font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ready to upload
                  </span>
                )}
              </div>
              <div className="max-h-52 overflow-y-auto rounded-xl border border-border text-xs">
                <table className="w-full text-left">
                  <thead className="bg-muted/60 text-muted-foreground sticky top-0">
                    <tr>
                      <th className="p-2">#</th>
                      <th className="p-2">Answer</th>
                      <th className="p-2">Hint</th>
                      <th className="p-2">Aliases</th>
                      <th className="p-2">Diff</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRows.slice(0, 50).map((row, idx) => (
                      <tr key={idx} className="border-t border-border">
                        <td className="p-2 text-muted-foreground">{idx + 1}</td>
                        <td className="p-2 font-bold">{row.answer}</td>
                        <td className="p-2 text-game-accent font-semibold">{row.hintWord}</td>
                        <td className="p-2 text-muted-foreground">{row.aliases.join(", ") || "—"}</td>
                        <td className="p-2">{row.difficulty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={!canUpload}
            className="w-full h-12 font-bold bg-game-accent text-game-accent-fg hover:bg-game-accent/90 rounded-xl gap-2"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Uploading…
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" /> Upload Word Pack
              </>
            )}
          </Button>
        </GameCard>
      </form>

      {/* Existing Uploaded Packs */}
      {uploadedPacks && uploadedPacks.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
            Uploaded Packs in Convex ({uploadedPacks.length})
          </h2>
          <div className="flex flex-col gap-2">
            {uploadedPacks.map((pack) => (
              <GameCard key={pack._id} className="flex items-center justify-between p-3.5">
                <div className="flex flex-col">
                  <span className="font-bold text-sm">{pack.name}</span>
                  <span className="text-xs text-muted-foreground font-mono">
                    uploaded:{pack.slug} · {pack.entryCount} words
                  </span>
                </div>
                <span className="text-xs font-semibold text-game-safe">Active</span>
              </GameCard>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
