"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  IndianRupee,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { apiFetch } from "@/services/api";

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

function getPages(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => pages.add(p));

  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, idx) => {
    if (idx > 0 && p - sorted[idx - 1] > 1) result.push("...");
    result.push(p);
  });
  return result;
}

function StatCard({ title, value, detail, icon: Icon }) {
  return (
    <div className="border border-border bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-stone-500">{title}</span>
        <Icon size={18} className="text-wood" />
      </div>

      <p className="mt-4 font-display text-3xl text-forest">{value}</p>

      <p className="mt-1 text-[11px] text-stone-400">{detail}</p>
    </div>
  );
}

export default function SalesAnalytics() {
  const [sales, setSales] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSales = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      const data = await apiFetch(`/analytics/sales?${params}`);
      setSales(data.sales);
    } catch (err) {
      setError(err.message || "Failed to load sales analytics");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  if (loading && !sales) {
    return (
      <div className="py-16 text-center text-xs text-stone-400">
        Loading sales metrics...
      </div>
    );
  }

  if (error) {
    return (
      <p className="mt-6 border border-red-200 bg-red-50 p-4 text-xs text-red-700">
        {error}
      </p>
    );
  }

  if (!sales) return null;

  const failedAndCancelled =
    (sales.payments?.failed ?? 0) + (sales.bookings?.cancelled ?? 0);

  const pagination = sales.pagination || {
    page,
    limit: 10,
    total: sales.recentBookings.length,
    totalPages: 1,
  };

  return (
    <div className="mt-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-3xl text-forest">
            Sales Overview
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Confirmed revenue, payment conversions and category performance.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSales}
          disabled={loading}
          title="Refresh metrics"
          aria-label="Refresh sales metrics"
          className="grid size-10 place-items-center rounded-full bg-coffee text-white transition hover:bg-wood disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total bookings"
          value={sales.bookings.total}
          detail={`${sales.bookings.confirmed} confirmed · ${sales.bookings.pending} pending`}
          icon={CalendarCheck}
        />

        <StatCard
          title="Total revenue"
          value={formatCurrency(sales.revenue.total)}
          detail={`Avg ${formatCurrency(sales.revenue.averageBookingValue)} / booking`}
          icon={IndianRupee}
        />

        <StatCard
          title="Successful payments"
          value={sales.payments.successful}
          detail={`${formatCurrency(sales.payments.successfulAmount)} collected`}
          icon={CheckCircle2}
        />

        <StatCard
          title="Failed & cancelled"
          value={failedAndCancelled}
          detail={`${sales.payments.failed} failed payments · ${sales.bookings.cancelled} cancelled`}
          icon={XCircle}
        />
      </div>

      {/* Breakdowns */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-border bg-white p-5">
          <h3 className="font-display text-xl text-forest">
            Revenue by Room Category
          </h3>

          {sales.revenueByCategory.length === 0 ? (
            <p className="py-8 text-center text-xs text-stone-400">
              No confirmed category sales yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {sales.revenueByCategory.map((cat) => (
                <div
                  key={cat.roomTypeId}
                  className="flex items-center justify-between border-b border-border-subtle pb-2.5 text-xs last:border-0"
                >
                  <div>
                    <p className="font-semibold text-coffee">{cat.name}</p>
                    <p className="text-[11px] text-stone-400">
                      {cat.unitsSold} unit(s) sold
                    </p>
                  </div>
                  <p className="font-semibold text-forest">
                    {formatCurrency(cat.revenue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-border bg-white p-5">
          <h3 className="font-display text-xl text-forest">
            Payment & Tax Summary
          </h3>

          <div className="mt-4 space-y-2.5 border-b border-border-subtle pb-4 text-xs">
            <div className="flex justify-between">
              <span className="text-stone-500">Base Room Revenue</span>
              <span className="font-semibold text-coffee">
                {formatCurrency(sales.revenue.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">GST Collected</span>
              <span className="font-semibold text-coffee">
                {formatCurrency(sales.revenue.gst)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Promo Discounts Given</span>
              <span className="font-semibold text-wood">
                -{formatCurrency(sales.revenue.discounts)}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-2 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Successful Payments by Method
            </p>
            {sales.payments.byMethod.length === 0 ? (
              <p className="text-stone-400">No successful payments recorded.</p>
            ) : (
              sales.payments.byMethod.map((m) => (
                <div key={m.method} className="flex justify-between">
                  <span className="text-coffee">
                    {m.method} ({m.count})
                  </span>
                  <span className="font-semibold text-forest">
                    {formatCurrency(m.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Reservations & Payments Table with Pagination */}
      <div className="border border-border bg-white">
        <div className="flex items-center justify-between border-b border-border-subtle p-5">
          <div>
            <h3 className="font-display text-xl text-forest">
              Reservations & Payments
            </h3>
            <p className="mt-1 text-[10px] text-stone-400">
              {pagination.total} total reservations
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead className="border-b border-border-subtle bg-ivory/60 text-[10px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-5 py-3.5">Booking ID</th>
                <th className="px-5 py-3.5">Guest</th>
                <th className="px-5 py-3.5">Stay Dates</th>
                <th className="px-5 py-3.5">Booking Status</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {sales.recentBookings.map((b) => (
                <tr
                  key={b.id}
                  className="border-b border-border-subtle text-xs last:border-0"
                >
                  <td className="px-5 py-3.5 font-mono text-[11px] text-stone-500">
                    {b.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-coffee">{b.guestName}</p>
                    <p className="text-[11px] text-stone-400">{b.guestEmail}</p>
                  </td>
                  <td className="px-5 py-3.5 text-stone-500">
                    {new Date(b.checkIn).toLocaleDateString("en-IN")} –{" "}
                    {new Date(b.checkOut).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-5 py-3.5 text-[11px] font-semibold text-wood">
                    {b.status.replaceAll("_", " ")}
                  </td>
                  <td className="px-5 py-3.5 text-[11px] text-stone-500">
                    {b.payments?.[0]?.status || "PENDING"}
                    {b.payments?.[0]?.paymentMethod
                      ? ` (${b.payments[0].paymentMethod})`
                      : ""}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-coffee">
                    {formatCurrency(b.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex flex-col justify-between gap-4 border-t border-border-subtle px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-[10px] text-stone-500">
              Showing {(page - 1) * 10 + 1}–
              {Math.min(page * 10, pagination.total)} of {pagination.total}{" "}
              reservations
            </p>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="grid size-9 place-items-center border border-border text-forest transition hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft size={16} />
              </button>

              {getPages(page, pagination.totalPages).map((item, idx) =>
                item === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 text-xs text-stone-400"
                  >
                    ...
                  </span>
                ) : (
                  <button
                    type="button"
                    key={item}
                    disabled={loading}
                    onClick={() => setPage(item)}
                    aria-current={page === item ? "page" : undefined}
                    className={`grid size-9 place-items-center border text-xs transition ${
                      page === item
                        ? "border-forest bg-forest text-white"
                        : "border-border text-coffee hover:bg-ivory"
                    }`}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={page >= pagination.totalPages || loading}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                aria-label="Next page"
                className="grid size-9 place-items-center border border-border text-forest transition hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
