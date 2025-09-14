import { Router } from "express";
import { pool } from "../db.js";
import { badRequest, notFound } from "../utils/errors.js";
import { eventCreateSchema, eventUpdateSchema } from "../utils/validation.js";
import { requireAdmin, authOptional } from "../middleware/auth.js";
import pino from "pino";

const logger = pino();
const router = Router();

// Public list: upcoming events
router.get("/", authOptional, async (req, res) => {
  logger.info("List events request");
  const page = Math.max(parseInt(String(req.query.page || "1")), 1);
  const pageSize = Math.min(Math.max(parseInt(String(req.query.limit || "20")), 1), 100);
  const offset = (page - 1) * pageSize;

  const { rows } = await pool.query(
    `SELECT e.*,
            GREATEST(e.capacity - e.booked_count, 0) AS tickets_remaining
       FROM events e
      WHERE e.status = 'PUBLISHED' AND e.starts_at >= now()
      ORDER BY e.starts_at ASC
      LIMIT $1 OFFSET $2`,
    [pageSize, offset]
  );

  res.json({ page, pageSize, items: rows });
});

// Get by id
router.get("/:id", async (req, res) => {
  logger.info({ eventId: req.params.id }, "Get event details request");
  const id = req.params.id;
  const { rows } = await pool.query(
    `SELECT e.*, GREATEST(e.capacity - e.booked_count, 0) AS tickets_remaining
       FROM events e WHERE id=$1`,
    [id]
  );
  if (!rows.length) throw notFound("Event not found");
  res.json(rows[0]);
});

// Admin create
router.post("/", requireAdmin, async (req, res) => {
  logger.info({ body: req.body }, "Create event request");
  const parsed = eventCreateSchema.safeParse(req.body);
  if (!parsed.success) throw badRequest("Invalid body", parsed.error.flatten());
  const { name, description, venue, starts_at, ends_at, capacity, status } = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO events (name, description, venue, starts_at, ends_at, capacity, status, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING *`,
    [name, description || null, venue, starts_at, ends_at || null, capacity, status || "PUBLISHED", req.auth!.userId]
  );
  res.status(201).json(rows[0]);
});

// Admin update
router.patch("/:id", requireAdmin, async (req, res) => {
  logger.info({ eventId: req.params.id, body: req.body }, "Update event request");
  const id = req.params.id;
  const parsed = eventUpdateSchema.safeParse(req.body);
  if (!parsed.success) throw badRequest("Invalid body", parsed.error.flatten());

  // Build dynamic update
  const fields = parsed.data;
  const keys = Object.keys(fields);
  if (!keys.length) return res.json({ ok: true });
  const sets = keys.map((k, i) => `${k}=$${i + 1}`).join(", ");
  const vals = keys.map((k) => (fields as any)[k]);
  vals.push(id);

  const { rows } = await pool.query(`UPDATE events SET ${sets} WHERE id=$${keys.length + 1} RETURNING *`, vals);
  if (!rows.length) throw notFound("Event not found");
  res.json(rows[0]);
});

// Admin delete (soft: set status CANCELLED)
router.delete("/:id", requireAdmin, async (req, res) => {
  logger.info({ eventId: req.params.id }, "Delete event request");
  const id = req.params.id;
  const { rowCount } = await pool.query(`UPDATE events SET status='CANCELLED' WHERE id=$1`, [id]);
  if (!rowCount) throw notFound("Event not found");
  res.status(204).send();
});

export default router;
