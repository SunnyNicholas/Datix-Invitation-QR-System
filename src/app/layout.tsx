import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Datix Solution",
  description: "Digital invitations with WhatsApp/SMS delivery and QR check-in, by Datix Solution.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-[#070B1A] text-orange-50 antialiased">
        {children}
      </body>
    </html>
  );
}
