import { Router } from "express";
import { pool } from "../db.js";
import { requireAdmin } from "../middleware/auth.js";
import pino from "pino";

const router = Router();
const logger = pino();

// List all events (admin) regardless of status
router.get("/events", requireAdmin, async (_req, res) => {
  logger.info("Admin list events request");
  const { rows } = await pool.query(
    `SELECT e.*, GREATEST(e.capacity - e.booked_count, 0) AS tickets_remaining
       FROM events e
       ORDER BY e.created_at DESC`
  );
  res.json(rows);
});

// Add admin user helper
router.post("/seed-admin", async (_req, res) => {
  logger.info("Admin seed request");
  // For convenience in demos: creates an admin if none exists with default creds
  const email = "admin@evently.local";
  const name = "Admin";
  const pass = "admin123";
  const bcrypt = (await import("bcryptjs")).default;
  const hash = await bcrypt.hash(pass, 10);

  const existing = await pool.query("SELECT 1 FROM users WHERE email=$1", [email]);
  if (!existing.rows.length) {
    await pool.query(
      "INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'ADMIN')",
      [email, name, hash]
    );
  }
  res.json({ email, password: pass, note: "Use /auth/login to obtain a token." });
});

export default router;
