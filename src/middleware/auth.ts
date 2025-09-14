import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { unauthorized, forbidden } from "../utils/errors.js";

export interface AuthUser {
  userId: string;
  role: "USER" | "ADMIN";
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export function authOptional(req: Request, _res: Response, next: NextFunction) {
  const hdr = req.headers.authorization;
  if (!hdr) return next();
  const [type, token] = hdr.split(" ");
  if (type !== "Bearer" || !token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthUser;
    req.auth = payload;
  } catch (_e) {}
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const hdr = req.headers.authorization;
  if (!hdr) throw unauthorized("Missing Authorization header");
  const [type, token] = hdr.split(" ");
  if (type !== "Bearer" || !token) throw unauthorized("Invalid Authorization header");
  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthUser;
    req.auth = payload;
    next();
  } catch (_e) {
    throw unauthorized("Invalid token");
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) throw unauthorized();
  if (req.auth.role !== "ADMIN") throw forbidden("Admins only");
  next();
}
