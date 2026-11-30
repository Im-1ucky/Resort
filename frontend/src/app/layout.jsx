import "./globals.css";
import { BookingProvider } from "@/contexts/BookingProvider";
import SiteOverlays from "@/components/layout/SiteOverlays";
import { AuthProvider } from "@/contexts/AuthProvider";
import { SiteConfigProvider } from "@/contexts/SiteConfigProvider";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"
).replace(/\/$/, "");

async function getSiteSettings() {
  try {
    const res = await fetch(`${API_URL}/settings`, { cache: "no-store" });
    if (!res.ok) return { resortName: "The Estate" };
    const data = await res.json();
    return data.settings || { resortName: "The Estate" };
  } catch {
    return { resortName: "The Estate" };
  }
}

export async function generateMetadata() {
  const { resortName } = await getSiteSettings();

  return {
    title: resortName,
    description: `Experience peaceful stays in the estates of Chikkamagaluru. Discover comfort, nature and unforgettable moments at ${resortName}.`,
    icons: {
      icon: "/images/logo/logo.svg",
      shortcut: "/images/logo/logo.svg",
      apple: "/images/logo/logo.svg",
    },
    openGraph: {
      title: `${resortName} | Stays in Chikkamagaluru`,
      description: "Experience peaceful stays in the estates of Chikkamagaluru.",
      type: "website",
    },
  };
}

export default async function RootLayout({ children }) {
  const initialConfig = await getSiteSettings();

  return (
    <html lang="en">
      <body>
        <SiteConfigProvider initialConfig={initialConfig}>
          <BookingProvider>
            <AuthProvider>{children}</AuthProvider>
            <SiteOverlays />
          </BookingProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
}
