import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import prisma from "../src/lib/prisma.js";

dotenv.config();

async function main() {
  // 1. Seed default site branding
  await prisma.siteSetting.upsert({
    where: { key: "resortName" },
    update: {},
    create: { key: "resortName", value: "The Estate" },
  });

  // 2. Seed role accounts from .env
  const staffAccounts = [
    {
      name: "Admin",
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: "ADMIN",
    },
    {
      name: "Reservations",
      email: process.env.RESERVATIONS_EMAIL,
      password: process.env.RESERVATIONS_PASSWORD,
      role: "RESERVATIONS",
    },
    {
      name: "Sales",
      email: process.env.SALES_EMAIL,
      password: process.env.SALES_PASSWORD,
      role: "SALES",
    },
    {
      name: "General Manager",
      email: process.env.GM_EMAIL,
      password: process.env.GM_PASSWORD,
      role: "GM",
    },
  ];

  for (const account of staffAccounts) {
    if (!account.email || !account.password) continue;

    const normalizedEmail = account.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(account.password, 10);

    await prisma.user.upsert({
      where: { email: normalizedEmail },
      update: {
        name: account.name,
        passwordHash,
        role: account.role,
        isActive: true,
      },
      create: {
        name: account.name,
        email: normalizedEmail,
        passwordHash,
        role: account.role,
        isActive: true,
      },
    });
  }

  // 3. Seed room categories + photos + descriptions + amenities + physical rooms + daily rates
  const roomCategories = [
    {
      name: "ROOM",
      roomPrefix: "R",
      startingNumber: 101,
      maxGuests: 4,
      count: 16,
      area: 400,
      baseRate: 5000,
      shortDescription: "Estate-view room surrounded by coffee plantations.",
      description:
        "Thoughtfully appointed room set amid the coffee estates of Chikkamagaluru with natural light and quiet views.",
      amenities: ["Wi-Fi", "Air Conditioning", "Coffee Maker", "Wardrobe"],
      images: [
        "/images/rooms/standardroom/1.jpg",
        "/images/rooms/standardroom/2.jpg",
        "/images/rooms/standardroom/3.jpg",
      ],
    },
    {
      name: "DELUXE ROOM",
      roomPrefix: "DR",
      startingNumber: 101,
      maxGuests: 4,
      count: 10,
      area: 550,
      baseRate: 7000,
      shortDescription: "Spacious deluxe room with private seating and plantation views.",
      description:
        "An upgraded estate room offering extra living space, refined furnishings, and calm morning views across the greenery.",
      amenities: ["Wi-Fi", "Air Conditioning", "Private Balcony", "Coffee & Tea Station", "Smart TV"],
      images: [
        "/images/rooms/deluxeroom/1.jpg",
        "/images/rooms/deluxeroom/2.png",
        "/images/rooms/deluxeroom/3.png",
      ],
    },
    {
      name: "VILLA",
      roomPrefix: "V",
      startingNumber: 101,
      maxGuests: 8,
      count: 6,
      area: 900,
      baseRate: 10000,
      shortDescription: "Private estate villa suited for families and groups.",
      description:
        "A standalone villa nestled in the estate grounds with generous room to unwind, gather, and enjoy the hills.",
      amenities: ["Wi-Fi", "Air Conditioning", "Living Area", "Outdoor Seating", "Coffee Maker"],
      images: [
        "/images/rooms/standardvilla/1.jpg",
        "/images/rooms/standardvilla/2.jpg",
        "/images/rooms/standardvilla/3.jpg",
      ],
    },
    {
      name: "DELUXE VILLA",
      roomPrefix: "DV",
      startingNumber: 101,
      maxGuests: 8,
      count: 4,
      area: 1200,
      baseRate: 14000,
      shortDescription: "Expansive deluxe villa with elevated estate views and lounge space.",
      description:
        "Our flagship villa retreat featuring expanded indoor-outdoor space, serene estate surroundings, and full comforts for extended stays.",
      amenities: ["Wi-Fi", "Air Conditioning", "Private Lounge", "Outdoor Deck", "Coffee & Tea Station"],
      images: [
        "/images/rooms/deluxevilla/1.jpg",
        "/images/rooms/deluxevilla/2.jpg",
        "/images/rooms/deluxevilla/3.jpg",
      ],
    },
  ];

  const ratePlan = await prisma.ratePlan.upsert({
    where: { name: "STANDARD" },
    update: {},
    create: { name: "STANDARD" },
  });

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (const cat of roomCategories) {
    const roomType = await prisma.roomType.upsert({
      where: { name: cat.name },
      update: {
        roomPrefix: cat.roomPrefix,
        startingNumber: cat.startingNumber,
        maxGuests: cat.maxGuests,
        area: cat.area,
        amenities: cat.amenities,
        images: cat.images,
        shortDescription: cat.shortDescription,
        description: cat.description,
      },
      create: {
        name: cat.name,
        roomPrefix: cat.roomPrefix,
        startingNumber: cat.startingNumber,
        maxGuests: cat.maxGuests,
        totalUnits: cat.count,
        area: cat.area,
        amenities: cat.amenities,
        images: cat.images,
        shortDescription: cat.shortDescription,
        description: cat.description,
      },
    });

    const existingRooms = await prisma.room.count({
      where: { roomTypeId: roomType.id },
    });

    if (existingRooms === 0) {
      await prisma.room.createMany({
        data: Array.from({ length: cat.count }, (_, idx) => ({
          roomNumber: `${cat.roomPrefix}${cat.startingNumber + idx}`,
          roomTypeId: roomType.id,
          isActive: true,
        })),
      });
    }

    const totalUnits = await prisma.room.count({
      where: { roomTypeId: roomType.id, isRetired: false },
    });

    await prisma.roomType.update({
      where: { id: roomType.id },
      data: { totalUnits },
    });

    await prisma.dailyRate.upsert({
      where: {
        roomTypeId_ratePlanId_date: {
          roomTypeId: roomType.id,
          ratePlanId: ratePlan.id,
          date: today,
        },
      },
      update: {},
      create: {
        roomTypeId: roomType.id,
        ratePlanId: ratePlan.id,
        date: today,
        price: cat.baseRate,
        gstRate: 18,
      },
    });
  }

  console.log("Database seeded successfully with Deluxe rooms & villas!");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
