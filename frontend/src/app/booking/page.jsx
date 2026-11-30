"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import BookingPage from "@/screens/booking/BookingPage";
import { useAuth } from "@/contexts/AuthProvider";

export default function BookingRoute() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const incompleteProfile =
    user?.role?.toUpperCase() === "GUEST" &&
    (!user.name?.trim() || user.name.trim() === "Guest");

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
    } else if (incompleteProfile) {
      router.replace("/complete-profile");
    }
  }, [user, loading, incompleteProfile, router]);

  if (loading || !user || incompleteProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-coffee">
        Checking your profile...
      </div>
    );
  }

  return (
    <>
      <Suspense fallback={<div className="p-10">Loading booking...</div>}>
        <BookingPage />
      </Suspense>
    </>
  );
}
