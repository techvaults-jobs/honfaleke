import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

// Fraunces gives headlines the weight of the chamber; Plus Jakarta Sans keeps
// body text and the agents' screens easy to read on small phones.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz", "SOFT"] });

const SITE = process.env.SITE_URL ?? "https://honfaleke.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Hon. Abiodun James Faleke · Ikeja Federal Constituency", template: "%s · Hon. Abiodun Faleke" },
  description:
    "Member, House of Representatives for Ikeja Federal Constituency since 2011 and Chairman, House Committee on Finance. His record across Ikeja, Ojodu and Onigbongbo, and his 2027 campaign.",
  openGraph: { type: "website", siteName: "Hon. Abiodun James Faleke", images: ["/images/og-faleke.jpg"] },
};

export const viewport: Viewport = { themeColor: "#0a1c38", width: "device-width", initialScale: 1 };

const RELOAD_ON_STALE_FILES = `(function(){function r(){try{var k="fm_reloaded_at",n=Date.now();if(n-(+sessionStorage.getItem(k)||0)<30000)return;sessionStorage.setItem(k,String(n))}catch(e){}location.reload()}
addEventListener("error",function(e){var t=e.target;if(t&&(t.tagName==="SCRIPT"||t.tagName==="LINK")&&/\\/_next\\/static\\//.test(t.src||t.href||""))r()},true);
addEventListener("unhandledrejection",function(e){if(/ChunkLoadError|Loading chunk|Failed to load chunk/i.test(String(e.reason&&e.reason.message||e.reason)))r()})})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${fraunces.variable}`}>
      <head>
        {/* Runs before the app's own files: if one of them fails to load (the page came
            from the previous version during a deploy), reload once to get the new one. */}
        <script dangerouslySetInnerHTML={{ __html: RELOAD_ON_STALE_FILES }} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <Toaster position="top-center" richColors closeButton toastOptions={{ classNames: { toast: "font-sans rounded-xl" } }} />
      </body>
    </html>
  );
}
