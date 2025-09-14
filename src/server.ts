import dotenv from "dotenv";
dotenv.config();
import { pool } from "./db.js";
import app from "./app.js";
import pino from "pino";

const logger = pino();
const port = Number(process.env.PORT || 8080);

async function main() {
  logger.info("Starting Evently backend server");
  // simple connectivity check
  await pool.query("SELECT 1");
  app.listen(port, () => {
    logger.info(`Evently API listening on :${port}`);
  });
}

main().catch((e) => {
  logger.error("Failed to start server", e);
  process.exit(1);
});
