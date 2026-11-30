const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"
).replace(/\/$/, "");

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/rooms"],
        disallow: [
          "/staff/",
          "/login",
          "/complete-profile",
          "/reset-password",
          "/my-bookings",
          "/booking",
          "/payment",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
