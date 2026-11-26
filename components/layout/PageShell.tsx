import { cn } from "@/lib/utils";

interface PageShellProps {
  children: React.ReactNode;
  className?: string;
  /** Vertically center content (default true) */
  centered?: boolean;
}

export function PageShell({ children, className, centered = true }: PageShellProps) {
  return (
    <div
      className={cn(
        "flex flex-col flex-1 w-full min-h-dvh",
        centered && "items-center justify-center",
        className
      )}
    >
      {children}
    </div>
  );
}
