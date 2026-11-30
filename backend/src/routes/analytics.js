import { Router } from "express";
import prisma from "../lib/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.use(authenticate);

// ADMIN OPERATIONAL OVERVIEW (System, inventory, staff & enquiries)
router.get("/admin", authorize("ADMIN"), async (req, res, next) => {
  try {
    const [
      totalCategories,
      activeRooms,
      blockedRooms,
      totalStaff,
      activeStaff,
      activePromos,
      totalEnquiries,
      openEnquiries,
    ] = await Promise.all([
      prisma.roomType.count(),
      prisma.room.count({ where: { isRetired: false, isActive: true } }),
      prisma.room.count({ where: { isRetired: false, isActive: false } }),
      prisma.user.count({
        where: { role: { in: ["RESERVATIONS", "SALES", "ADMIN", "GM"] } },
      }),
      prisma.user.count({
        where: {
          role: { in: ["RESERVATIONS", "SALES", "ADMIN", "GM"] },
          isActive: true,
        },
      }),
      prisma.promoCode.count({ where: { isActive: true } }),
      prisma.enquiry.count(),
      prisma.enquiry.count({
        where: { status: { notIn: ["RESOLVED", "CLOSED"] } },
      }),
    ]);

    return res.json({
      success: true,
      overview: {
        totalCategories,
        activeRooms,
        blockedRooms,
        totalStaff,
        activeStaff,
        activePromos,
        totalEnquiries,
        openEnquiries,
      },
    });
  } catch (error) {
    next(error);
  }
});

// SALES & REVENUE DASHBOARD (SALES & GM)
router.get("/sales", authorize("ADMIN", "SALES", "GM"), async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));

    const [
      totalBookings,
      confirmedBookings,
      pendingBookings,
      cancelledBookings,
      expiredBookings,
      failedBookings,
      revenueAgg,
      successfulPaymentsCount,
      successfulPaymentsAgg,
      failedPaymentsCount,
      pendingPaymentsCount,
      paymentsByMethod,
      confirmedItems,
      recentBookings,
    ] = await Promise.all([
      prisma.booking.count(),
      prisma.booking.count({ where: { status: "CONFIRMED" } }),
      prisma.booking.count({ where: { status: "PENDING_PAYMENT" } }),
      prisma.booking.count({ where: { status: "CANCELLED" } }),
      prisma.booking.count({ where: { status: "EXPIRED" } }),
      prisma.booking.count({ where: { status: "FAILED" } }),

      prisma.booking.aggregate({
        where: { status: "CONFIRMED" },
        _sum: {
          totalAmount: true,
          subtotal: true,
          gstAmount: true,
          discountAmount: true,
        },
      }),

      prisma.payment.count({ where: { status: "SUCCESS" } }),
      prisma.payment.aggregate({
        where: { status: "SUCCESS" },
        _sum: { amount: true },
      }),
      prisma.payment.count({ where: { status: "FAILED" } }),
      prisma.payment.count({ where: { status: "PENDING" } }),

      prisma.payment.groupBy({
        by: ["paymentMethod"],
        where: { status: "SUCCESS" },
        _count: { id: true },
        _sum: { amount: true },
      }),

      prisma.bookingItem.findMany({
        where: { booking: { status: "CONFIRMED" } },
        select: {
          quantity: true,
          totalAmount: true,
          roomType: {
            select: { id: true, name: true },
          },
        },
      }),

      prisma.booking.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          guestName: true,
          guestEmail: true,
          checkIn: true,
          checkOut: true,
          totalAmount: true,
          status: true,
          createdAt: true,
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              status: true,
              paymentMethod: true,
            },
          },
        },
      }),
    ]);

    // Aggregate confirmed revenue & room nights sold per room category
    const categoryMap = new Map();
    for (const item of confirmedItems) {
      const key = item.roomType.id;
      if (!categoryMap.has(key)) {
        categoryMap.set(key, {
          roomTypeId: key,
          name: item.roomType.name,
          unitsSold: 0,
          revenue: 0,
        });
      }
      const entry = categoryMap.get(key);
      entry.unitsSold += item.quantity;
      entry.revenue += Number(item.totalAmount);
    }

    const revenueByCategory = [...categoryMap.values()].sort(
      (a, b) => b.revenue - a.revenue
    );

    const averageBookingValue =
      confirmedBookings > 0
        ? Number(revenueAgg._sum.totalAmount ?? 0) / confirmedBookings
        : 0;

    return res.json({
      success: true,
      sales: {
        bookings: {
          total: totalBookings,
          confirmed: confirmedBookings,
          pending: pendingBookings,
          cancelled: cancelledBookings,
          expired: expiredBookings,
          failed: failedBookings,
        },
        revenue: {
          total: Number(revenueAgg._sum.totalAmount ?? 0),
          subtotal: Number(revenueAgg._sum.subtotal ?? 0),
          gst: Number(revenueAgg._sum.gstAmount ?? 0),
          discounts: Number(revenueAgg._sum.discountAmount ?? 0),
          averageBookingValue,
        },
        payments: {
          successful: successfulPaymentsCount,
          successfulAmount: Number(successfulPaymentsAgg._sum.amount ?? 0),
          failed: failedPaymentsCount,
          pending: pendingPaymentsCount,
          byMethod: paymentsByMethod.map((entry) => ({
            method: entry.paymentMethod || "UNSPECIFIED",
            count: entry._count.id,
            amount: Number(entry._sum.amount ?? 0),
          })),
        },
        revenueByCategory,
        recentBookings,
        pagination: {
          page,
          limit,
          total: totalBookings,
          totalPages: Math.ceil(totalBookings / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
