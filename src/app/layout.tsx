import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NUNSMADA – Tournois Ultimate Ninja Storm Connections",
    template: "%s | NUNSMADA",
  },
  description:
    "Plateforme communautaire de tournois e-sport Naruto x Boruto: Ultimate Ninja Storm Connections à Madagascar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="dark">
      <body className="flex min-h-screen flex-col antialiased">
        {children}
        <Toaster richColors theme="dark" position="top-right" />
      </body>
    </html>
  );
}
