import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scana — AI appliance support",
  description:
    "Universal appliance platform. Scan QR codes, register warranties, file claims, download manuals, and get AI-powered support for every brand.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" style={{ colorScheme: "light" }}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="icon" href="/scana-logo.svg" />
        <link rel="shortcut icon" href="/scana-logo.svg" />
        <link rel="apple-touch-icon" href="/scana-logo.svg" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-full flex flex-col"
        style={{
          fontFamily: "var(--font-sans)",
          backgroundColor: "var(--color-bg)",
          color: "var(--color-text)",
        }}
      >
        {children}
      </body>
    </html>
  );
}
