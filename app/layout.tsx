import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/sonner";
import { ConvexClientProvider } from "@/components/providers/ConvexClientProvider";
import { ConnectionBanner } from "@/components/layout/ConnectionBanner";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "Imposter: Who Is? — Social Deduction Party Game",
  description:
    "A fast, minimal, Hinglish-friendly party game for 3-10 players. Play offline on one device or online in private rooms.",
  applicationName: "Imposter: Who Is?",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Imposter",
  },
  openGraph: {
    type: "website",
    title: "Imposter: Who Is?",
    description:
      "3–10 players. One secret word. One imposter. Play offline or online in private rooms.",
    siteName: "Imposter: Who Is?",
  },
  twitter: {
    card: "summary",
    title: "Imposter: Who Is?",
    description:
      "3–10 players. One secret word. One imposter. Play offline or online in private rooms.",
  },
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full">
      <body className="min-h-full flex flex-col bg-background text-foreground antialiased selection:bg-amber-500/30 selection:text-amber-200">
        <ConnectionBanner />
        <ConvexClientProvider>
          {children}
        </ConvexClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
