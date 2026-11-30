import { z } from "zod";
import express from "express";
import prisma from "../lib/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";

const availabilityQuerySchema = z
  .object({
    checkIn: z.iso.date(),
    checkOut: z.iso.date(),
    adults: z.coerce.number().int().min(1).max(20),
    children: z.coerce.number().int().min(0).max(20).default(0),
  })
  .refine((data) => data.checkOut > data.checkIn, {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  })
  .refine(
    (data) => data.checkIn >= new Date().toISOString().slice(0, 10),
    {
      message: "Check-in cannot be in the past",
      path: ["checkIn"],
    }
  );

const router = express.Router();

const roundMoney = (amount) =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

router.get("/", async (req, res) => {
  const result = availabilityQuerySchema.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid search parameters",
      errors: result.error.issues,
    });
  }

  const { checkIn, checkOut, adults, children } = result.data;

  const startDate = new Date(`${checkIn}T00:00:00.000Z`);
  const endDate = new Date(`${checkOut}T00:00:00.000Z`);
  const now = new Date();

  try {
    // Fetch active room categories.
    const roomTypes = await prisma.roomType.findMany({
      where: { isActive: true },
    });

    // Only categories that can accommodate the guests.
    const suitableRoomTypes = roomTypes.filter(
      (roomType) => roomType.maxGuests >= adults + children
    );

    const roomTypeIds = suitableRoomTypes.map((type) => type.id);

    // Fetch inventory, bookings, blackouts and STANDARD rates.
    const [
      allotments,
      bookings,
      blackouts,
      ratesInRange,
      previousRates,
    ] = await Promise.all([
        prisma.websiteAllotment.findMany({
          where: {
            roomTypeId: { in: roomTypeIds },
            date: { gte: startDate, lt: endDate },
          },
        }),

        prisma.booking.findMany({
          where: {
            checkIn: { lt: endDate },
            checkOut: { gt: startDate },
            OR: [
              { status: "CONFIRMED" },
              {
                status: "PENDING_PAYMENT",
                holdExpiresAt: { gt: now },
              },
            ],
          },
          include: {
            items: true,
            roomAssignments: {
              include: {
                room: true,
              },
            },
          },
        }),

        prisma.blackoutDate.findMany({
          where: {
            date: { gte: startDate, lt: endDate },
            OR: [
              { roomTypeId: null },
              { roomTypeId: { in: roomTypeIds } },
            ],
          },
        }),

        // Rates that become effective during the requested stay.
        prisma.dailyRate.findMany({
          where: {
            roomTypeId: { in: roomTypeIds },
            date: { gte: startDate, lt: endDate },
            ratePlan: {
              is: { name: "STANDARD" },
            },
          },
          select: {
            roomTypeId: true,
            date: true,
            price: true,
            gstRate: true,
          },
          orderBy: {
            date: "asc",
          },
        }),

        // Latest rate effective before check-in for each room category.
        Promise.all(
          suitableRoomTypes.map((roomType) =>
            prisma.dailyRate.findFirst({
              where: {
                roomTypeId: roomType.id,
                date: { lt: startDate },
                ratePlan: {
                  is: { name: "STANDARD" },
                },
              },
              orderBy: {
                date: "desc",
              },
              select: {
                roomTypeId: true,
                date: true,
                price: true,
                gstRate: true,
              },
            })
          )
        ),
      ]);

    // Do not advertise inventory if an existing active booking
    // has not received all its required physical room assignments.
    for (const booking of bookings) {
      for (const item of booking.items) {
        const assignedCount = booking.roomAssignments.filter(
          (assignment) =>
            assignment.room.roomTypeId === item.roomTypeId
        ).length;

        if (assignedCount < item.quantity) {
          return res.status(409).json({
            success: false,
            message:
              "Existing bookings need physical room assignments before availability can be displayed. Please contact reservations.",
          });
        }
      }
    }

    // Index rates by room category and date for quick lookup.
    const rateMap = new Map();

    const allRates = [
      ...previousRates.filter(Boolean),
      ...ratesInRange,
    ];

    for (const rate of allRates) {
      if (!rateMap.has(rate.roomTypeId)) {
        rateMap.set(rate.roomTypeId, []);
      }

      rateMap.get(rate.roomTypeId).push(rate);
    }

    // Ensure rates are ordered chronologically.
    for (const roomRates of rateMap.values()) {
      roomRates.sort((a, b) => a.date.getTime() - b.date.getTime());
    }

    // Calculate the price for one unit of a room category.
    const calculatePricing = (roomTypeId) => {
      let baseTotal = 0;
      let gstTotal = 0;

      const nightlyRates = [];
      const roomRates = rateMap.get(roomTypeId) || [];

      let rateIndex = 0;
      let effectiveRate = null;

      for (
        let night = new Date(startDate);
        night < endDate;
        night.setUTCDate(night.getUTCDate() + 1)
      ) {
        const dateKey = night.toISOString().slice(0, 10);

        // Find the latest rate effective on or before this night.
        while (
          rateIndex < roomRates.length &&
          roomRates[rateIndex].date <= night
        ) {
          effectiveRate = roomRates[rateIndex];
          rateIndex++;
        }

        // No rate has been configured for this night.
        if (!effectiveRate) {
          return null;
        }

        const basePrice = Number(effectiveRate.price);
        const gstRate = Number(effectiveRate.gstRate);

        const gstAmount = roundMoney(
          (basePrice * gstRate) / 100
        );

        const nightlyTotal = roundMoney(basePrice + gstAmount);

        baseTotal += basePrice;
        gstTotal += gstAmount;

        nightlyRates.push({
          date: dateKey,
          basePrice: roundMoney(basePrice),
          gstRate,
          gstAmount,
          totalWithTax: nightlyTotal,
        });
      }

      baseTotal = roundMoney(baseTotal);
      gstTotal = roundMoney(gstTotal);

      return {
        ratePlan: "STANDARD",
        currency: "INR",
        nights: nightlyRates.length,
        baseTotal,
        gstTotal,
        totalWithTax: roundMoney(baseTotal + gstTotal),
        averageBasePerNight: roundMoney(
          baseTotal / nightlyRates.length
        ),
        nightlyRates,
      };
    };

    const availableRoomTypes = await Promise.all(
      suitableRoomTypes.map(async (roomType) => {
        const isBlocked = blackouts.some(
          (blackout) =>
            blackout.roomTypeId === null ||
            blackout.roomTypeId === roomType.id
        );

        // Find physical rooms available for the entire stay.
        const availableRooms = await prisma.room.findMany({
          where: {
            roomTypeId: roomType.id,
            isActive: true,
            isRetired: false,
            assignments: {
              none: {
                booking: {
                  checkIn: { lt: endDate },
                  checkOut: { gt: startDate },
                  OR: [
                    { status: "CONFIRMED" },
                    {
                      status: "PENDING_PAYMENT",
                      holdExpiresAt: { gt: now },
                    },
                  ],
                },
              },
            },
          },
          orderBy: { roomNumber: "asc" },
          select: { id: true },
        });

        const categoryBookings = bookings.flatMap((booking) =>
          booking.items
            .filter((item) => item.roomTypeId === roomType.id)
            .map((item) => ({
              checkIn: booking.checkIn,
              checkOut: booking.checkOut,
              quantity: item.quantity,
            }))
        );

        const categoryAllotments = allotments.filter(
          (item) => item.roomTypeId === roomType.id
        );

        let minimumAllotmentAvailability = roomType.totalUnits;

        // Check website allotment for every night.
        for (
          let night = new Date(startDate);
          night < endDate;
          night.setUTCDate(night.getUTCDate() + 1)
        ) {
          const bookedUnits = categoryBookings
            .filter(
              (booking) =>
                booking.checkIn <= night &&
                booking.checkOut > night
            )
            .reduce((total, booking) => total + booking.quantity, 0);

          const allotment = categoryAllotments.find(
            (item) => item.date.getTime() === night.getTime()
          );

          const allottedUnits =
            allotment?.allottedUnits ?? roomType.totalUnits;

          const availableUnits = Math.max(
            0,
            allottedUnits - bookedUnits
          );

          minimumAllotmentAvailability = Math.min(
            minimumAllotmentAvailability,
            availableUnits
          );
        }

        const pricing = calculatePricing(roomType.id);

        return {
          id: roomType.id,
          name: roomType.name,
          maxGuests: roomType.maxGuests,
          totalUnits: roomType.totalUnits,
          isActive: roomType.isActive,
          isBlocked,
          availableUnits: isBlocked
            ? 0
            : Math.min(
                availableRooms.length,
                minimumAllotmentAvailability
              ),
          pricing,
        };
      })
    );

    // Cheapest base price first. Categories without complete
    // pricing are placed at the end.
    availableRoomTypes.sort((a, b) => {
      if (a.pricing === null && b.pricing === null) return 0;
      if (a.pricing === null) return 1;
      if (b.pricing === null) return -1;

      return a.pricing.baseTotal - b.pricing.baseTotal;
    });

    return res.status(200).json({
      success: true,
      search: {
        checkIn,
        checkOut,
        adults,
        children,
      },
      roomTypes: availableRoomTypes,
    });
  } catch (error) {
    console.error("Availability search failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check availability",
    });
  }
});

const matrixQuerySchema = z.object({
  startDate: z.iso.date().optional(),
  days: z.coerce.number().int().min(1).max(31).default(7),
});

// STAFF AVAILABILITY MATRIX
router.get(
  "/matrix",
  authenticate,
  authorize("ADMIN", "RESERVATIONS", "GM"),
  async (req, res) => {
    const parsed = matrixQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid matrix parameters",
        errors: parsed.error.issues,
      });
    }

    const todayIst = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    const startStr = parsed.data.startDate || todayIst;
    const { days } = parsed.data;

    const rangeStart = new Date(`${startStr}T00:00:00.000Z`);
    const rangeEnd = new Date(rangeStart);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + days);

    const now = new Date();

    const dates = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(rangeStart);
      d.setUTCDate(d.getUTCDate() + i);
      dates.push(d.toISOString().slice(0, 10));
    }

    try {
      const [roomTypes, minRates, bookings, blackouts] = await Promise.all([
        prisma.roomType.findMany({
          include: {
            rooms: {
              where: { isRetired: false },
              orderBy: { roomNumber: "asc" },
              select: {
                id: true,
                roomNumber: true,
                isActive: true,
              },
            },
          },
        }),
        prisma.dailyRate.groupBy({
          by: ["roomTypeId"],
          where: {
            ratePlan: {
              is: { name: "STANDARD" },
            },
          },
          _min: { price: true },
        }),
        prisma.booking.findMany({
          where: {
            checkIn: { lt: rangeEnd },
            checkOut: { gt: rangeStart },
            OR: [
              { status: "CONFIRMED" },
              { status: "PAYMENT_REVIEW" },
              {
                status: "PENDING_PAYMENT",
                holdExpiresAt: { gt: now },
              },
            ],
          },
          select: {
            id: true,
            guestName: true,
            guestEmail: true,
            guestPhone: true,
            checkIn: true,
            checkOut: true,
            adults: true,
            children: true,
            totalAmount: true,
            status: true,
            holdExpiresAt: true,
            roomAssignments: {
              select: {
                roomId: true,
              },
            },
          },
        }),
        prisma.blackoutDate.findMany({
          where: {
            date: { gte: rangeStart, lt: rangeEnd },
          },
          select: {
            date: true,
            roomTypeId: true,
          },
        }),
      ])
      const priceByTypeId = new Map(
        minRates.map((r) => [r.roomTypeId, Number(r._min.price ?? Infinity)])
      )
      roomTypes.sort((a, b) => {
        const priceA = priceByTypeId.get(a.id) ?? Infinity;
        const priceB = priceByTypeId.get(b.id) ?? Infinity;
        if (priceA !== priceB) return priceA - priceB;
        return a.name.localeCompare(b.name);
      });

      // Map roomId -> list of overlapping active bookings
      const bookingsByRoom = new Map();
      for (const booking of bookings) {
        const formattedBooking = {
          id: booking.id,
          shortId: booking.id.slice(0, 8).toUpperCase(),
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          guestPhone: booking.guestPhone,
          checkIn: booking.checkIn.toISOString().slice(0, 10),
          checkOut: booking.checkOut.toISOString().slice(0, 10),
          adults: booking.adults,
          children: booking.children,
          totalAmount: Number(booking.totalAmount),
          status: booking.status,
          holdExpiresAt: booking.holdExpiresAt
            ? booking.holdExpiresAt.toISOString()
            : null,
        };

        for (const assignment of booking.roomAssignments) {
          if (!bookingsByRoom.has(assignment.roomId)) {
            bookingsByRoom.set(assignment.roomId, []);
          }
          bookingsByRoom.get(assignment.roomId).push(formattedBooking);
        }
      }

      const categories = roomTypes.map((type) => ({
        id: type.id,
        name: type.name,
        roomPrefix: type.roomPrefix,
        isActive: type.isActive,
        rooms: type.rooms.map((room) => {
          const roomBookings = bookingsByRoom.get(room.id) || [];

          const slots = dates.map((dateStr) => {
            if (!room.isActive) {
              return { date: dateStr, status: "BLOCKED", booking: null };
            }

            const matchedBooking = roomBookings.find(
              (b) => b.checkIn <= dateStr && b.checkOut > dateStr
            );

            if (matchedBooking) {
              return {
                date: dateStr,
                status:
                  matchedBooking.status === "PENDING_PAYMENT"
                    ? "LOCKED"
                    : "BOOKED",
                booking: matchedBooking,
              };
            }

            const isBlackout = blackouts.some(
              (b) =>
                b.date.toISOString().slice(0, 10) === dateStr &&
                (b.roomTypeId === null || b.roomTypeId === type.id)
            );

            if (isBlackout) {
              return { date: dateStr, status: "BLACKOUT", booking: null };
            }

            return { date: dateStr, status: "AVAILABLE", booking: null };
          });

          return {
            id: room.id,
            roomNumber: room.roomNumber,
            isActive: room.isActive,
            slots,
          };
        }),
      }));

      return res.json({
        success: true,
        startDate: startStr,
        days,
        dates,
        categories,
      });
    } catch (error) {
      console.error("Availability matrix failed:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to load availability calender",
      });
    }
  }
);

export default router;
