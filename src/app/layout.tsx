import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreHydrator } from "@/components/layout/store-hydrator";

const plex = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const serif = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Graduate360 | Graduate outcome intelligence and early warning",
    template: "%s | Graduate360",
  },
  description:
    "Graduate360 shows university leaders which programmes produce graduates who are employed but not in degree-aligned work, why, what to do and whether it worked. Interactive prototype with SAMPLE DATA.",
};

export const viewport: Viewport = {
  themeColor: "#0a0b0d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plex.variable} ${plexMono.variable} ${serif.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <TooltipProvider delay={150}>
          <StoreHydrator />
          {children}
          <Toaster position="top-right" richColors={false} />
        </TooltipProvider>
      </body>
    </html>
  );
}
