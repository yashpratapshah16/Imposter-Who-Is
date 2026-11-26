"use client";

import { Button } from "@/components/ui/button";
import { GameCard } from "@/components/game/GameCard";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <GameCard className="w-full max-w-sm flex flex-col gap-4 border-border shadow-xl">
        <div className="flex flex-col gap-1.5">
          <h2 id="confirm-dialog-title" className="text-lg font-extrabold text-foreground">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 h-11 rounded-xl font-semibold"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isLoading}
            className="flex-1 h-11 rounded-xl font-bold"
          >
            {isLoading ? "Leaving…" : confirmLabel}
          </Button>
        </div>
      </GameCard>
    </div>
  );
}
