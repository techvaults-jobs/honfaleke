import type { Metadata, Viewport } from "next";
import { ServiceWorker } from "@/components/install-app";

export const metadata: Metadata = {
  title: "Field",
  robots: { index: false, follow: false },
  manifest: "/api/manifest",
  appleWebApp: { capable: true, title: "Faleke Field", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-180.png" },
};

export const viewport: Viewport = { themeColor: "#0a1c38", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function FieldLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ServiceWorker />
      {children}
    </>
  );
}
