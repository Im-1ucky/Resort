"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, CalendarRange, TrendingUp, Inbox } from "lucide-react";
import { useRouter } from "next/navigation";
import { useStaffAuth } from "@/contexts/StaffAuthProvider";
import EnquiryInbox from "@/components/staff/EnquiryInbox";
import AvailabilityMatrix from "@/components/staff/AvailabilityMatrix";
import SalesAnalytics from "@/components/staff/SalesAnalytics";

export default function StaffDashboardPage() {
  const { user } = useStaffAuth();
  const router = useRouter();
  const role = user?.role?.toUpperCase();

  const [activeTab, setActiveTab] = useState("default");

  useEffect(() => {
    if (role === "RESERVATIONS") setActiveTab("matrix");
    else if (role === "SALES" || role === "GM") setActiveTab("sales");
    else setActiveTab("enquiries");
  }, [role]);

  const tabs = [];
  if (role === "SALES" || role === "GM") {
    tabs.push({ id: "sales", label: "Sales & Revenue", icon: TrendingUp });
  }
  if (role === "RESERVATIONS" || role === "GM") {
    tabs.push({
      id: "matrix",
      label: "Availability Matrix",
      icon: CalendarRange,
    });
  }
  tabs.push({ id: "enquiries", label: "Enquiries", icon: Inbox });

  return (
    <main className="min-h-screen bg-ivory px-5 py-8 text-coffee sm:px-10 lg:px-20 lg:py-12">
      <header className="flex flex-col justify-between gap-6 border-b border-[#dedbd2] pb-8 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/")}
            title="Go to homepage"
            aria-label="Go to homepage"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-transparent text-coffee transition hover:bg-white"
          >
            <ArrowLeft size={18} />
          </button>

          <h1 className="font-display text-4xl font-medium text-forest sm:text-[42px]">
            Good day, {user?.name || "Staff"}
          </h1>
        </div>

        <div className="text-right">
          <strong className="block text-sm">{user?.name}</strong>
          <span className="text-[10px] tracking-widest text-wood">
            {user?.role}
          </span>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1500px]">
        {tabs.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2 border-b border-[#dedbd2] pb-4">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold transition ${
                  activeTab === id
                    ? "bg-forest text-white"
                    : "border border-[#dedbd2] bg-white text-coffee hover:bg-ivory"
                }`}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>
        )}

        {activeTab === "matrix" && (role === "RESERVATIONS" || role === "GM") ? (
          <AvailabilityMatrix />
        ) : activeTab === "sales" && (role === "SALES" || role === "GM") ? (
          <SalesAnalytics />
        ) : (
          <EnquiryInbox />
        )}
      </div>
    </main>
  );
}
