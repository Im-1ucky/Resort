import express from "express";
import { z } from "zod";
import prisma from "../lib/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

const DEFAULTS = {
  resortName: "The Estate",
};

const updateSchema = z.object({
  resortName: z.string().trim().min(2, "Name is too short").max(60),
});

router.get("/", async (_req, res) => {
  try {
    const rows = await prisma.siteSetting.findMany();
    const settings = { ...DEFAULTS };
    for (const row of rows) settings[row.key] = row.value;
    return res.json({ success: true, settings });
  } catch (error) {
    console.error("Failed to fetch settings:", error);
    return res.json({ success: true, settings: DEFAULTS });
  }
});

router.patch("/", authenticate, authorize("ADMIN"), async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid resort name",
    });
  }

  await prisma.siteSetting.upsert({
    where: { key: "resortName" },
    update: { value: parsed.data.resortName },
    create: { key: "resortName", value: parsed.data.resortName },
  });

  return res.json({
    success: true,
    settings: { resortName: parsed.data.resortName },
  });
});

export default router;
