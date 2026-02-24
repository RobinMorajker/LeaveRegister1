import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leave Register 2026",
  description: "Medical Officer Leave Register - EL Distribution 2026",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
