import type { Metadata, Viewport } from "next";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource/eb-garamond/600.css";
import "@fontsource/frank-ruhl-libre/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Antiquities Map",
  description: "Archaeological sites of Israel on a historic-style map. Choose an era to see its sites.",
};

// The site is a static export, so the policy goes in a <meta> tag rather than a response header. Next's inline
// bootstrap scripts need 'unsafe-inline'; development also needs eval and the hot-reload socket.
const isDev = process.env.NODE_ENV === "development";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  // Site photos come from Wikimedia Commons, which redirects to upload.wikimedia.org.
  "img-src 'self' data: blob: https://commons.wikimedia.org https://upload.wikimedia.org",
  // Map tiles, and the Wikipedia summary shown on a site card.
  `connect-src 'self' https://tiles.openfreemap.org https://en.wikipedia.org${isDev ? " ws: wss:" : ""}`,
  // MapLibre runs its workers from blob: URLs.
  "worker-src 'self' blob:",
  "child-src blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

export const viewport: Viewport = { themeColor: "#ecdfbd" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
      </head>
      <body>{children}</body>
    </html>
  );
}
