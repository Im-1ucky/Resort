"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Check,
  Lock,
  CalendarCheck,
  Ban,
  X,
  Mail,
  Phone,
  Users,
  Hash,
  IndianRupee,
  Clock,
} from "lucide-react";
import { apiFetch } from "@/services/api";

function getTodayIst() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatDayHeader(dateStr) {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

function formatRangeLabel(startStr, endStr) {
  const start = new Date(`${startStr}T00:00:00.000Z`);
  const end = new Date(`${endStr}T00:00:00.000Z`);
  const s = start.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
  const e = end.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${s} – ${e}`;
}

function countNights(checkIn, checkOut) {
  const ms =
    Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`);
  return Math.max(1, Math.round(ms / (24 * 60 * 60 * 1000)));
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

export default function AvailabilityMatrix() {
  const [startDate, setStartDate] = useState(getTodayIst);
  const [matrix, setMatrix] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedSlot, setSelectedSlot] = useState(null);

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        startDate,
        days: "7",
      });
      const data = await apiFetch(`/availability/matrix?${params}`);
      setMatrix(data);
    } catch (err) {
      setError(err.message || "Failed to load availability calender");
    } finally {
      setLoading(false);
    }
  }, [startDate]);

  useEffect(() => {
    loadMatrix();
  }, [loadMatrix]);

  const filteredCategories = useMemo(() => {
    if (!matrix?.categories) return [];

    return matrix.categories
      .filter(
        (cat) => selectedCategory === "ALL" || cat.id === selectedCategory
      )
      .map((cat) => ({
        ...cat,
        rooms: cat.rooms.filter((room) => {
          if (statusFilter === "ALL") return true;
          return room.slots.some((slot) => slot.status === statusFilter);
        }),
      }))
      .filter((cat) => cat.rooms.length > 0);
  }, [matrix, selectedCategory, statusFilter]);

  const dates = matrix?.dates || [];

  return (
    <div className="mt-8 space-y-6">
      {/* Header & Legend */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-3xl text-forest">
            Availability Calender
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Click any Booked or Locked slot to inspect guest and reservation details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="flex items-center gap-2">
            <span className="size-3 rounded-sm bg-emerald-600" />
            Available
          </span>
          <span className="flex items-center gap-2">
            <span className="size-3 rounded-sm bg-amber-500" />
            Temp Hold (Locked)
          </span>
          <span className="flex items-center gap-2">
            <span className="size-3 rounded-sm bg-red-600" />
            Booked
          </span>
          <span className="flex items-center gap-2">
            <span className="size-3 rounded-sm bg-stone-300" />
            Blocked / Blackout
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#e8e4db] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 border border-[#dedbd2] px-3 py-2 text-xs font-semibold text-coffee">
            <Calendar size={15} className="text-forest" />
            <span>
              {dates.length > 0
                ? formatRangeLabel(dates[0], dates[dates.length - 1])
                : startDate}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setStartDate((d) => addDays(d, -7))}
            className="flex items-center gap-1 border border-[#dedbd2] px-3 py-2 text-xs text-coffee transition hover:bg-ivory"
          >
            <ChevronLeft size={14} />
            Previous Week
          </button>

          <button
            type="button"
            onClick={() => setStartDate(getTodayIst())}
            className="border border-[#dedbd2] px-3 py-2 text-xs text-coffee transition hover:bg-ivory"
          >
            Today
          </button>

          <button
            type="button"
            onClick={() => setStartDate((d) => addDays(d, 7))}
            className="flex items-center gap-1 border border-[#dedbd2] px-3 py-2 text-xs text-coffee transition hover:bg-ivory"
          >
            Next Week
            <ChevronRight size={14} />
          </button>

          <input
            type="date"
            value={startDate}
            onChange={(e) => e.target.value && setStartDate(e.target.value)}
            aria-label="Jump to start date"
            className="border border-[#dedbd2] px-2.5 py-1.5 text-xs outline-none focus:border-forest"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="border border-[#dedbd2] bg-white px-3 py-2 text-xs outline-none focus:border-forest"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Has Available</option>
            <option value="LOCKED">Has Locked Hold</option>
            <option value="BOOKED">Has Booked</option>
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by room category"
            className="border border-[#dedbd2] bg-white px-3 py-2 text-xs outline-none focus:border-forest"
          >
            <option value="ALL">All Categories</option>
            {(matrix?.categories || []).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadMatrix}
            disabled={loading}
            title="Refresh matrix"
            aria-label="Refresh availability matrix"
            className="grid size-9 place-items-center border border-[#dedbd2] text-coffee transition hover:bg-ivory disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {error && (
        <p className="border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </p>
      )}

      {/* Matrix Grid */}
      <div className="overflow-x-auto border border-[#e8e4db] bg-white">
        {loading ? (
          <p className="py-16 text-center text-xs text-stone-400">
            Loading room availability...
          </p>
        ) : filteredCategories.length === 0 ? (
          <p className="py-16 text-center text-xs text-stone-400">
            No rooms match the selected filters.
          </p>
        ) : (
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#dedbd2] bg-ivory/80 text-xs font-semibold text-coffee">
                <th className="w-40 px-5 py-3.5">Room</th>
                {dates.map((dateStr) => (
                  <th key={dateStr} className="px-2 py-3.5 text-center">
                    {formatDayHeader(dateStr)}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredCategories.map((category) => (
                <CategorySection
                  key={category.id}
                  category={category}
                  colSpan={dates.length + 1}
                  onSelectSlot={(roomNumber, categoryName, slot) =>
                    setSelectedSlot({
                      roomNumber,
                      categoryName,
                      ...slot,
                    })
                  }
                />
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Customer Details Modal */}
      {selectedSlot?.booking && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          onClick={() => setSelectedSlot(null)}
        >
          <div
            className="w-full max-w-md border border-[#dedbd2] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#eeeae2] pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-stone-400">
                  {selectedSlot.categoryName}
                </p>
                <div className="mt-1 flex items-center gap-2.5">
                  <h3 className="font-display text-2xl text-forest">
                    {selectedSlot.roomNumber}
                  </h3>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white ${
                      selectedSlot.status === "LOCKED"
                        ? "bg-amber-500"
                        : "bg-red-600"
                    }`}
                  >
                    {selectedSlot.status === "LOCKED"
                      ? "LOCKED · PAYMENT PENDING"
                      : "BOOKED"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                aria-label="Close booking details"
                className="p-1 text-stone-400 transition hover:text-coffee"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <p className="font-serif italic text-stone-500">
                Booking Details
              </p>

              <div className="flex items-center justify-between border-b border-[#f4f1ea] pb-2">
                <span className="flex items-center gap-2 text-stone-500">
                  <Hash size={13} /> Booking ID
                </span>
                <span className="font-mono font-semibold text-coffee">
                  {selectedSlot.booking.shortId}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#f4f1ea] pb-2">
                <span className="text-stone-500">Guest</span>
                <span className="font-semibold text-coffee">
                  {selectedSlot.booking.guestName}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#f4f1ea] pb-2">
                <span className="flex items-center gap-2 text-stone-500">
                  <Mail size={13} /> Email
                </span>
                <span className="text-coffee">
                  {selectedSlot.booking.guestEmail}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#f4f1ea] pb-2">
                <span className="flex items-center gap-2 text-stone-500">
                  <Phone size={13} /> Phone
                </span>
                <span className="text-coffee">
                  {selectedSlot.booking.guestPhone}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#f4f1ea] pb-2">
                <span className="flex items-center gap-2 text-stone-500">
                  <Calendar size={13} /> Dates
                </span>
                <span className="font-medium text-coffee">
                  {formatRangeLabel(
                    selectedSlot.booking.checkIn,
                    selectedSlot.booking.checkOut
                  )}{" "}
                  (
                  {countNights(
                    selectedSlot.booking.checkIn,
                    selectedSlot.booking.checkOut
                  )}{" "}
                  {countNights(
                    selectedSlot.booking.checkIn,
                    selectedSlot.booking.checkOut
                  ) === 1
                    ? "Night"
                    : "Nights"}
                  )
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#f4f1ea] pb-2">
                <span className="flex items-center gap-2 text-stone-500">
                  <Users size={13} /> Guests
                </span>
                <span className="text-coffee">
                  {selectedSlot.booking.adults} Adults,{" "}
                  {selectedSlot.booking.children} Children
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-[#f4f1ea] pb-2">
                <span className="flex items-center gap-2 text-stone-500">
                  <IndianRupee size={13} /> Total Amount
                </span>
                <span className="font-semibold text-forest">
                  {formatCurrency(selectedSlot.booking.totalAmount)}
                </span>
              </div>

              {selectedSlot.status === "LOCKED" &&
                selectedSlot.booking.holdExpiresAt && (
                  <div className="flex items-center justify-between rounded bg-amber-50 px-3 py-2 text-amber-800">
                    <span className="flex items-center gap-2">
                      <Clock size={13} /> Hold Expires
                    </span>
                    <span className="font-semibold">
                      {new Date(
                        selectedSlot.booking.holdExpiresAt
                      ).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedSlot(null)}
                className="bg-forest px-5 py-2 text-xs font-semibold text-white transition hover:bg-forest-dark"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CategorySection({ category, colSpan, onSelectSlot }) {
  return (
    <>
      <tr className="border-y border-[#e8e4db] bg-cream/60">
        <td
          colSpan={colSpan}
          className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-wood"
        >
          {category.name}
        </td>
      </tr>

      {category.rooms.map((room) => (
        <tr
          key={room.id}
          className="border-b border-[#eeeae2] last:border-0 hover:bg-ivory/40"
        >
          <td className="px-5 py-3 text-xs font-semibold text-coffee">
            {room.roomNumber}
          </td>

          {room.slots.map((slot) => {
            if (slot.status === "BOOKED") {
              return (
                <td key={slot.date} className="px-1.5 py-2 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectSlot(room.roomNumber, category.name, slot)
                    }
                    title={`Booked by ${slot.booking?.guestName} — Click for details`}
                    className="inline-flex w-full max-w-[104px] items-center justify-center gap-1 rounded bg-red-600 px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-red-700"
                  >
                    BOOKED <CalendarCheck size={12} />
                  </button>
                </td>
              );
            }

            if (slot.status === "LOCKED") {
              return (
                <td key={slot.date} className="px-1.5 py-2 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectSlot(room.roomNumber, category.name, slot)
                    }
                    title={`Hold by ${slot.booking?.guestName} — Click for details`}
                    className="inline-flex w-full max-w-[104px] items-center justify-center gap-1 rounded bg-amber-500 px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-amber-600"
                  >
                    LOCKED <Lock size={12} />
                  </button>
                </td>
              );
            }

            if (slot.status === "BLOCKED" || slot.status === "BLACKOUT") {
              return (
                <td key={slot.date} className="px-1.5 py-2 text-center">
                  <span className="inline-flex w-full max-w-[104px] items-center justify-center gap-1 rounded bg-stone-200 px-2 py-1.5 text-[11px] font-medium text-stone-600">
                    {slot.status === "BLACKOUT" ? "BLACKOUT" : "BLOCKED"}{" "}
                    <Ban size={11} />
                  </span>
                </td>
              );
            }

            return (
              <td key={slot.date} className="px-1.5 py-2 text-center">
                <span className="inline-flex w-full max-w-[104px] items-center justify-center gap-1 rounded bg-emerald-600 px-2 py-1.5 text-[11px] font-semibold text-white">
                  AV <Check size={12} />
                </span>
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
