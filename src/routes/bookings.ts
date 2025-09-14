import { Router } from "express";
import { pool, withTransaction } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { badRequest, conflict, notFound } from "../utils/errors.js";
import { bookingCreateSchema } from "../utils/validation.js";
import pino from "pino";

const router = Router();
const logger = pino();

// Create booking with strict concurrency control.
// Uses row-level locking on the event row to prevent overselling.
router.post("/", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId, body: req.body }, "Booking request received");
  const parsed = bookingCreateSchema.safeParse(req.body);
  if (!parsed.success) throw badRequest("Invalid body", parsed.error.flatten());
  const { event_id, quantity, waitlist_if_full, seats } = parsed.data;
  const userId = req.auth!.userId;

  if (!Array.isArray(seats) || seats.length !== quantity) {
    throw badRequest("You must select exactly 'quantity' seats.");
  }

  const result = await withTransaction(async (tx) => {
    // Lock event row to serialize bookings for this event
    const evRes = await tx.query(
      "SELECT id, capacity, booked_count, status FROM events WHERE id=$1 FOR UPDATE",
      [event_id]
    );
    if (!evRes.rows.length) throw notFound("Event not found");
    const ev = evRes.rows[0];
    if (ev.status !== "PUBLISHED") throw conflict("Event is not bookable");

    // Check if user already has a confirmed booking for this event
    const dup = await tx.query(
      "SELECT id FROM bookings WHERE user_id=$1 AND event_id=$2 AND status='CONFIRMED'",
      [userId, event_id]
    );
    if (dup.rows.length) throw conflict("You already have a confirmed booking for this event");

    // Check seat availability
    const seatRes = await tx.query(
      `SELECT id, seat_number, is_booked FROM seats WHERE event_id=$1 AND seat_number = ANY($2) FOR UPDATE`,
      [event_id, seats]
    );
    if (seatRes.rows.length !== seats.length) {
      throw conflict("One or more selected seats do not exist.");
    }
    if (seatRes.rows.some(s => s.is_booked)) {
      throw conflict("One or more selected seats are already booked.");
    }

    if (ev.booked_count + quantity > ev.capacity) {
      if (waitlist_if_full) {
        const wl = await tx.query(
          "INSERT INTO waitlist (event_id, user_id) VALUES ($1,$2) RETURNING *",
          [event_id, userId]
        );
        return { waitlisted: true, waitlist: wl.rows[0] };
      }
      throw conflict("Sold out or insufficient tickets remaining");
    }

    // Book
    const bookingRes = await tx.query(
      `INSERT INTO bookings (user_id, event_id, quantity, status)
       VALUES ($1,$2,$3,'CONFIRMED') RETURNING *`,
      [userId, event_id, quantity]
    );
    await tx.query(
      "UPDATE events SET booked_count = booked_count + $1 WHERE id=$2",
      [quantity, event_id]
    );
    // Mark seats as booked
    await tx.query(
      `UPDATE seats SET is_booked=TRUE, booked_by=$1, booked_at=NOW()
       WHERE event_id=$2 AND seat_number = ANY($3)`,
      [userId, event_id, seats]
    );

    return { booking: bookingRes.rows[0], waitlisted: false };
  });

  if (result.waitlisted) {
    logger.info({ user: req.auth?.userId, event_id: req.body.event_id }, "User waitlisted");
    return res.status(202).json({ message: "Added to waitlist", ...result });
  }
  logger.info({ user: req.auth?.userId, booking: result.booking }, "Booking confirmed");
  res.status(201).json(result);
});

// Cancel booking
router.delete("/:id", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId, booking_id: req.params.id }, "Cancel booking request");
  const id = req.params.id;
  const userId = req.auth!.userId;

  await withTransaction(async (tx) => {
    // Lock booking and event
    const bRes = await tx.query(
      `SELECT b.*, e.id as event_id, e.capacity, e.booked_count
         FROM bookings b
         JOIN events e ON e.id = b.event_id
        WHERE b.id=$1 AND b.user_id=$2 FOR UPDATE`,
      [id, userId]
    );
    if (!bRes.rows.length) throw notFound("Booking not found");
    const row = bRes.rows[0];
    if (row.status !== "CONFIRMED") return; // idempotent

    // cancel booking
    await tx.query("UPDATE bookings SET status='CANCELLED', cancelled_at=now() WHERE id=$1", [id]);
    await tx.query("UPDATE events SET booked_count = booked_count - $1 WHERE id=$2", [row.quantity, row.event_id]);

    // Try to promote from waitlist (promote one at a time, quantity=1)
    const remainingRes = await tx.query("SELECT capacity, booked_count FROM events WHERE id=$1", [row.event_id]);
    const remaining = remainingRes.rows[0].capacity - remainingRes.rows[0].booked_count;

    if (remaining > 0) {
      // pick earliest waiting entries up to remaining
      const wl = await tx.query(
        `SELECT id, user_id FROM waitlist
          WHERE event_id=$1
          ORDER BY created_at ASC
          LIMIT $2 FOR UPDATE SKIP LOCKED`,
        [row.event_id, remaining]
      );

      for (const w of wl.rows) {
        // promote with quantity=1 for simplicity
        await tx.query(
          "INSERT INTO bookings (user_id, event_id, quantity, status) VALUES ($1,$2,1,'CONFIRMED')",
          [w.user_id, row.event_id]
        );
        await tx.query("UPDATE events SET booked_count = booked_count + 1 WHERE id=$1", [row.event_id]);
        await tx.query("DELETE FROM waitlist WHERE id=$1", [w.id]);
        // Create notification for user
        await tx.query(
          `INSERT INTO notifications (user_id, event_id, type, message) VALUES ($1, $2, $3, $4)`,
          [w.user_id, row.event_id, 'waitlist_promotion', 'You have been promoted from the waitlist and your booking is confirmed!']
        );
      }
    }
  });

  logger.info({ user: req.auth?.userId, booking_id: req.params.id }, "Booking cancelled");
  res.status(204).send();
});

// My bookings
router.get("/", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId }, "Get booking history");
  const userId = req.auth!.userId;
  const { rows } = await pool.query(
    `SELECT b.*, e.name as event_name, e.venue, e.starts_at, e.ends_at
       FROM bookings b
       JOIN events e ON e.id = b.event_id
      WHERE b.user_id=$1
      ORDER BY b.created_at DESC`,
    [userId]
  );
  res.json(rows);
});

// Get my waitlist entries
router.get("/waitlist", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId }, "Get waitlist entries");
  const userId = req.auth!.userId;
  const { rows } = await pool.query(
    `SELECT w.*, e.name as event_name, e.venue, e.starts_at, e.ends_at
       FROM waitlist w
       JOIN events e ON e.id = w.event_id
      WHERE w.user_id=$1
      ORDER BY w.created_at ASC`,
    [userId]
  );
  res.json(rows);
});

// List available seats for an event
router.get("/:eventId/seats", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId, eventId: req.params.eventId }, "Get available seats");
  const eventId = req.params.eventId;
  const { rows } = await pool.query(
    `SELECT seat_number FROM seats WHERE event_id=$1 AND is_booked=FALSE ORDER BY seat_number ASC`,
    [eventId]
  );
  res.json({ available_seats: rows.map(r => r.seat_number) });
});

// Get my notifications
router.get("/notifications", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId }, "Get notifications");
  const userId = req.auth!.userId;
  const { rows } = await pool.query(
    `SELECT n.*, e.name as event_name, e.venue, e.starts_at, e.ends_at
       FROM notifications n
       LEFT JOIN events e ON e.id = n.event_id
      WHERE n.user_id=$1
      ORDER BY n.created_at DESC`,
    [userId]
  );
  res.json(rows);
});

export default router;
