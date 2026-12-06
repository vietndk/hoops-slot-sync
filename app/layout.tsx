import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "HoopsSlot",
  description: "Pickup basketball rosters and quick polls.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 font-sans text-white antialiased">{children}</body>
    </html>
  );
}
