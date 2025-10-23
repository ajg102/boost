import type { Metadata, Viewport } from "next";

import { ThemeProvider } from "components/theme-provider";
import { FloatingBugReport } from "components/ui/floating-bug-report";
import { Toaster } from "components/ui/sonner";

import AnonBootstrap, { Gate } from "components/auth/signIn";
import { TrackingProvider } from "components/tracking";
import { SessionProvider } from "next-auth/react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Boost - By Entrepreneurs, for Entrepreneurs",
  description:
    "Boost is an AI-powered matchmaking platform for entrepreneurial support organizations. It helps organizations engage more founders, reduce friction, and create better outcomes — all powered by AI.",
  keywords:
    "boost, entrepreneur, startup, ecosystem, ai, matchmaking, journey, support, organization, platform, funding, impact, data, insights, scale, partnerships",
  authors: [{ name: "Alex Glick" }],
  openGraph: {
    title: "Boost - By Entrepreneurs, for Entrepreneurs",
    description:
      "Boost is an AI-powered matchmaking platform for entrepreneurial support organizations. It helps organizations engage more founders, reduce friction, and create better outcomes — all powered by AI.",
    url: "https://getboost.tech/",
    siteName: "boost",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Boost - By Entrepreneurs, for Entrepreneurs",
    description:
      "Boost is an AI-powered matchmaking platform for entrepreneurial support organizations. It helps organizations engage more founders, reduce friction, and create better outcomes — all powered by AI.",
    images: ["https://getboost.tech/favicon.ico"],
  },
  robots: "index, follow",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1.0,
};

/**
 * Renders the root HTML shell and wraps app content with global providers.
 *
 * The layout emits an <html lang="en"> structure with favicon links, site manifest, and Google Fonts preconnects in the head.
 * The <body> applies antialiased text, mounts a site-wide Toaster, and wraps `children` with SessionProvider → TrackingProvider → ThemeProvider
 * so session, tracking, and theme context are available to the entire app.
 *
 * @param children - App content to render inside the global providers
 * @returns The root HTML layout element for the application
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-title" content="Boost" />
        <link rel="manifest" href="/site.webmanifest" />

        {/* PRELOAD FONTS USED BY BUILT-IN THEMES */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`antialiased`}>
        <SessionProvider refetchOnWindowFocus={true}>
          <AnonBootstrap />
          <Gate>
            <TrackingProvider>
              <ThemeProvider>
                {children}
                <FloatingBugReport />
              </ThemeProvider>

              <Toaster closeButton />
            </TrackingProvider>
          </Gate>
        </SessionProvider>
      </body>
    </html>
  );
}
