import { Router } from "express";
import { pool } from "../db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { badRequest, unauthorized } from "../utils/errors.js";
import { loginSchema, registerSchema } from "../utils/validation.js";
import pino from "pino";

const router = Router();
const logger = pino();
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

router.post("/register", async (req, res) => {
  logger.info({ body: req.body }, "User registration request");
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) throw badRequest("Invalid body", parsed.error.flatten());
  const { email, name, password } = parsed.data;
  const { rowCount } = await pool.query("SELECT 1 FROM users WHERE email=$1", [email]);
  if (rowCount) throw badRequest("Email already registered");
  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    "INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'USER') RETURNING id, email, name, role",
    [email, name, hash]
  );
  const user = rows[0];
  const token = jwt.sign(
    { userId: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
  res.status(201).json({ token, user });
});

router.post("/login", async (req, res) => {
  logger.info({ body: req.body }, "User login request");
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) throw badRequest("Invalid body", parsed.error.flatten());
  const { email, password } = parsed.data;
  const { rows } = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
  if (!rows.length) throw unauthorized("Invalid email or password");
  const user = rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw unauthorized("Invalid email or password");
  const token = jwt.sign(
    { userId: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
  res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

export default router;
