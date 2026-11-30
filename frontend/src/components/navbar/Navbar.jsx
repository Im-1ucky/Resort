"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthProvider";
import { UserRound, LogOut } from "lucide-react";
import { usePathname } from "next/navigation";
import { useSiteConfig } from "@/contexts/SiteConfigProvider";

export default function Navbar() {

  const pathname = usePathname();
  const { user, loading, logout } = useAuth();

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  const hiddenRoutes = [
    "/login",
    "/complete-profile",
    "/booking",
    "/payment",
  ];

  const { resortName } = useSiteConfig();

  const shouldHide =
    hiddenRoutes.includes(pathname) ||
    pathname.startsWith("/payment/");

  if (shouldHide) return null;

  const role = user?.role?.toUpperCase();

  const href = !user
    ? "/login"
    : role === "GUEST"
      ? "/my-bookings"
      : role === "ADMIN"
        ? "/staff/admin"
        : "/staff/dashboard";

  const label = !user
    ? "Sign In"
    : role === "GUEST"
      ? "My Bookings"
      : role === "ADMIN"
        ? "Admin"
        : "Dashboard";

  return (
    <header className="absolute inset-x-0 top-0 z-50 w-full">
      <div className="flex h-[60px] w-full items-center justify-between bg-cream px-3 sm:h-[72px] sm:px-6 lg:px-10">
        <Link
          href="/"
          className="relative flex min-w-0 shrink items-center gap-2 text-coffee sm:-left-10 sm:gap-3"
        >
          <img
            src="/images/logo/logo.svg"
            alt={resortName}
            className="h-7 w-9 shrink-0 object-contain sm:h-13 sm:w-38"
          />

          <div className="-ml-1.5 flex min-w-0 flex-col justify-center gap-1 sm:-ml-7">
            <span className="whitespace-nowrap font-display text-sm leading-none tracking-[0.12em] sm:text-[23px] sm:tracking-[0.16em]">
              {resortName.toUpperCase()}
            </span>
            <span className="whitespace-nowrap text-[6px] font-medium leading-none tracking-[0.18em] sm:text-[10px] sm:tracking-[0.25em]">
              RESORT &amp; STAYS
            </span>
          </div>
        </Link>

        {!loading && (
          <div className="flex shrink-0 items-center gap-2">
            {user && (
              <button
                onClick={handleLogout}
                aria-label="Logout"
                title="Logout"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-2.5 py-2 text-xs font-semibold text-coffee-dark transition hover:bg-cream sm:gap-2 sm:rounded-xl sm:px-5 sm:py-3 sm:text-sm"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}

            <Link
              href={href}
              aria-label={label}
              title={label}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-coffee px-2.5 py-2 text-xs font-semibold !text-white transition hover:bg-coffee-dark sm:gap-2 sm:rounded-xl sm:px-6 sm:py-3 sm:text-base"
            >
              <UserRound size={17} strokeWidth={2} />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
