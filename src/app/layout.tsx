import type { Metadata, Viewport } from "next";
import { Inter, Nunito } from "next/font/google";

import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], weight: "800" });

export const metadata: Metadata = {
  title: { default: "Menú de la peque", template: "%s · Menú de la peque" },
  description: "El menú diario de la peque: comida para el termo y cena ligera.",
  applicationName: "Menú de la peque",
  appleWebApp: { capable: true, title: "Menú peque", statusBarStyle: "default" },
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#5B74A6" },
    { media: "(prefers-color-scheme: dark)", color: "#171512" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
