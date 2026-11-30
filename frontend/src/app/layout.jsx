import "./globals.css";
import { BookingProvider } from "@/contexts/BookingProvider";
import SiteOverlays from "@/components/layout/SiteOverlays";
import { AuthProvider } from "@/contexts/AuthProvider";
import { SiteConfigProvider } from "@/contexts/SiteConfigProvider";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"
).replace(/\/$/, "");

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"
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
  const description = `Experience peaceful stays in the coffee estates of Chikkamagaluru. Discover rooms, villas, nature and unhurried getaways at ${resortName}.`;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${resortName} | Stays in Chikkamagaluru`,
      template: `%s | ${resortName}`,
    },
    description,
    keywords: [
      resortName,
      "Chikkamagaluru resort",
      "stay Chikkamagaluru",
      "luxury villas Chikkamagaluru",
      "rooms Chikkamagaluru",
      "Chikkamagaluru trip",
      "weekend getaway Karnataka",
    ],
    alternates: {
      canonical: "/",
    },
    icons: {
      icon: "/images/logo/logo.svg",
      shortcut: "/images/logo/logo.svg",
      apple: "/images/logo/logo.svg",
    },
    openGraph: {
      title: `${resortName} | Stays in Chikkamagaluru`,
      description,
      url: SITE_URL,
      siteName: resortName,
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: "/images/logo/logo.svg",
          alt: resortName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${resortName} | Stays in Chikkamagaluru`,
      description,
    },
  };
}

export default async function RootLayout({ children }) {
  const initialConfig = await getSiteSettings();
  const resortName = initialConfig?.resortName || "The Estate";

  const lodgingJsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: resortName,
    url: SITE_URL,
    description: `Experience peaceful stays in the coffee estates of Chikkamagaluru at ${resortName}.`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Chikkamagaluru",
      addressRegion: "Karnataka",
      addressCountry: "IN",
    },
  };

  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(lodgingJsonLd) }}
        />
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
