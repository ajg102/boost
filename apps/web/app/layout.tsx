import { auth } from "auth";
import EnsureAuth from "components/auth/ensure-auth";
import { ThemeProvider } from "components/theme-provider";
import { TrackingProvider } from "components/tracking";
import { PageViewTracker } from "components/tracking/page-view-tracker";
import { FloatingBugReport } from "components/ui/floating-bug-report";
import { Toaster } from "components/ui/sonner";
import type { Metadata, Viewport } from "next";
import { SessionProvider } from "next-auth/react";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-poppins",
});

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
 * Renders the application's HTML root and supplies global contexts and chrome.
 *
 * The returned layout includes standard head assets (favicons, manifest, font preconnects), an antialiased body, and mounts the app `children` inside session, tracking, and theme providers along with global UI components.
 *
 * @param children - App content to render inside the global providers
 * @returns The HTML root element containing the app wrapped with session, tracking, and theme providers
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-title" content="Boost" />
        <link rel="manifest" href="/site.webmanifest" />
      </head>
      <body className={`${poppins.variable} antialiased`}>
        <SessionProvider refetchOnWindowFocus={true} session={session}>
          <EnsureAuth>
            <TrackingProvider>
              <PageViewTracker />
              <ThemeProvider>{children}</ThemeProvider>
            </TrackingProvider>
          </EnsureAuth>
        </SessionProvider>
        <FloatingBugReport />
        <Toaster closeButton />
      </body>
    </html>
  );
}
