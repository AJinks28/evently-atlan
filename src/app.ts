import express from "express";
import cors from "cors";
import helmet from "helmet";
import pino from "pino";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import eventsRoutes from "./routes/events.js";
import bookingsRoutes from "./routes/bookings.js";
import adminRoutes from "./routes/admin.js";
import analyticsRoutes from "./routes/analytics.js";
import { HttpError } from "./utils/errors.js";

const app = express();
const logger = pino({
  transport: { target: "pino-pretty", options: { colorize: true } },
});
app.use((req, _res, next) => { (req as any).log = logger; next(); });

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const limiter = rateLimit({ windowMs: 60_000, max: 200 });
app.use(limiter);

app.get("/healthz", (_req, res) => res.json({ ok: true }));

app.use("/auth", authRoutes);
app.use("/events", eventsRoutes);
app.use("/bookings", bookingsRoutes);
app.use("/admin", adminRoutes);
app.use("/admin/analytics", analyticsRoutes);

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ err }, "Unhandled error");
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  console.error(err);
  return res.status(500).json({ error: "Internal Server Error" });
});

export default app;
