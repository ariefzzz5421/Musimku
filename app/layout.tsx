import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], weight: ["600", "700", "900"], style: ["normal", "italic"], variable: "--font-display", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://musimku.vercel.app"),
  title: "Musimku — Musim Hujan & Kemarau Indonesia",
  description: "Kalender musim Indonesia: pola hujan, kemarau, dan pancaroba per bulan, cuaca terkini per wilayah, dan prediksi musim BMKG.",
  applicationName: "Musimku",
  openGraph: {
    title: "Musimku — Musim Hujan & Kemarau Indonesia",
    description: "Pola musim per bulan, cuaca terkini, dan prediksi BMKG dalam satu kalender.",
    type: "website",
    siteName: "Musimku",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
    title: "Musimku — Musim Hujan & Kemarau Indonesia",
    description: "Pola musim per bulan, cuaca terkini, dan prediksi BMKG dalam satu kalender.",
  },
};

export const viewport: Viewport = { themeColor: "#0b0e0d", colorScheme: "dark light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${fraunces.variable} ${jakarta.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
