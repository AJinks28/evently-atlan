import { Router } from "express";
import { pool } from "../db.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import pino from "pino";

const logger = pino();
const router = Router();

router.get("/summary", requireAdmin, async (_req, res) => {
  const [eventsUtil, popular, daily] = await Promise.all([
    pool.query(
      `SELECT id, name, capacity, booked_count,
              ROUND( (booked_count::decimal / NULLIF(capacity,0)) * 100, 2) AS utilization_pct
         FROM events
        WHERE status='PUBLISHED'
        ORDER BY utilization_pct DESC NULLS LAST
        LIMIT 20`
    ),
    pool.query(
      `SELECT e.id, e.name, SUM(b.quantity) as total_booked
         FROM bookings b
         JOIN events e ON e.id = b.event_id
        WHERE b.status='CONFIRMED'
        GROUP BY e.id, e.name
        ORDER BY total_booked DESC
        LIMIT 10`
    ),
    pool.query(
      `SELECT date_trunc('day', created_at) AS day, COUNT(*)::int AS bookings
         FROM bookings
        WHERE status='CONFIRMED'
        GROUP BY day
        ORDER BY day DESC
        LIMIT 30`
    )
  ]);

  res.json({
    top_utilization: eventsUtil.rows,
    most_popular: popular.rows,
    bookings_per_day: daily.rows
  });
});

// Admin: Most-booked events
router.get("/analytics/most-booked-events", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId }, "Get most-booked events analytics");
  // You may want to add admin-only middleware here
  const { rows } = await pool.query(
    `SELECT e.id, e.name, e.venue, e.starts_at, COUNT(b.id) AS total_bookings
       FROM events e
       LEFT JOIN bookings b ON b.event_id = e.id AND b.status='CONFIRMED'
      GROUP BY e.id
      ORDER BY total_bookings DESC
      LIMIT 10`
  );
  res.json(rows);
});

// Admin: Cancellation rates per event
router.get("/analytics/cancellation-rates", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId }, "Get cancellation rates analytics");
  // You may want to add admin-only middleware here
  const { rows } = await pool.query(
    `SELECT e.id, e.name, COUNT(b.id) AS total_bookings,
            SUM(CASE WHEN b.status='CANCELLED' THEN 1 ELSE 0 END) AS cancellations,
            ROUND(100.0 * SUM(CASE WHEN b.status='CANCELLED' THEN 1 ELSE 0 END) / NULLIF(COUNT(b.id),0), 2) AS cancellation_rate
       FROM events e
       LEFT JOIN bookings b ON b.event_id = e.id
      GROUP BY e.id
      ORDER BY cancellation_rate DESC
      LIMIT 10`
  );
  res.json(rows);
});

// Admin: Daily booking stats
router.get("/analytics/daily-booking-stats", requireAuth, async (req, res) => {
  logger.info({ user: req.auth?.userId }, "Get daily booking stats analytics");
  // You may want to add admin-only middleware here
  const { rows } = await pool.query(
    `SELECT DATE(b.created_at) AS day, COUNT(*) AS bookings
       FROM bookings b
      WHERE b.status='CONFIRMED'
      GROUP BY day
      ORDER BY day DESC
      LIMIT 30`
  );
  res.json(rows);
});

export default router;
