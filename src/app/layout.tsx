import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreHydrator } from "@/components/layout/store-hydrator";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Graduate360 | Bridging Graduate Potential with Industry Opportunities",
    template: "%s | Graduate360",
  },
  description:
    "Graduate360 is an integrated graduate employability and career development ecosystem for Malaysia. Stakeholder demonstration prototype with fictional data.",
};

export const viewport: Viewport = {
  themeColor: "#0d0a22",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${geistMono.variable} h-full`}>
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
