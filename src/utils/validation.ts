import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(6),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const eventCreateSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  venue: z.string().min(1),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime().optional(),
  capacity: z.number().int().nonnegative(),
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED"]).optional(),
});

export const eventUpdateSchema = eventCreateSchema.partial();

export const bookingCreateSchema = z.object({
  event_id: z.string().uuid(),
  quantity: z.number().int().positive().default(1),
  waitlist_if_full: z.boolean().optional().default(true),
  seats: z.array(z.string()).min(1), // require at least one seat
}).refine(obj => obj.seats.length === obj.quantity, {
  message: "Number of seats must match quantity",
  path: ["seats"],
});
