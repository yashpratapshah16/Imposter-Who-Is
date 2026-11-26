"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavBackProps {
  href: string;
  label?: string;
  className?: string;
}

export function NavBack({ href, label = "Back", className }: NavBackProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors touch-target px-1",
        className
      )}
    >
      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
