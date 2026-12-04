import type { Metadata } from "next";
import { Manrope, Plus_Jakarta_Sans, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { brandConfig } from "@/config/brand";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(brandConfig.domain),
  title: {
    default: `${brandConfig.name} — ${brandConfig.tagline}`,
    template: `%s | ${brandConfig.name}`,
  },
  description: brandConfig.description,
  openGraph: {
    type: "website",
    siteName: brandConfig.name,
    title: `${brandConfig.name} — ${brandConfig.heroHeadline}`,
    description: brandConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${brandConfig.name} — ${brandConfig.tagline}`,
    description: brandConfig.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${jakarta.variable} ${inter.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#FFFFFF] text-[#171717] antialiased selection:bg-[#4285F4]/20 selection:text-[#171717]">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
