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

export const viewport: Viewport = { themeColor: "#ecdfbd" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
