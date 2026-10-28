import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GO-GREEN",
  description: "Sustainable coconut coir products.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}