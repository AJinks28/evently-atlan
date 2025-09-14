import { pool } from "./db.js";
import { addDays } from "./seed_util.js";

async function seed() {
  await pool.query("DELETE FROM bookings");
  await pool.query("DELETE FROM waitlist_entries");
  await pool.query("DELETE FROM events");
  await pool.query("DELETE FROM users");

  // Users
  const bcrypt = (await import("bcryptjs")).default;
  const adminHash = await bcrypt.hash("admin123", 10);
  const userHash = await bcrypt.hash("user1234", 10);

  const admin = await pool.query(
    "INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'ADMIN') RETURNING *",
    ["admin@example.com", "Admin", adminHash]
  );
  const user = await pool.query(
    "INSERT INTO users (email, name, password_hash, role) VALUES ($1,$2,$3,'USER') RETURNING *",
    ["user@example.com", "Test User", userHash]
  );

  // Events
  const now = new Date();
  const e1 = await pool.query(
    `INSERT INTO events (name, description, venue, starts_at, ends_at, capacity, status, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,'PUBLISHED',$7) RETURNING *`,
    [
      "Rock Concert", "Loud and fun.", "Stadium A", addDays(now, 7).toISOString(),
      addDays(now, 7, 2).toISOString(), 100, admin.rows[0].id
    ]
  );
  const e2 = await pool.query(
    `INSERT INTO events (name, description, venue, starts_at, capacity, status, created_by)
     VALUES ($1,$2,$3,$4,$5,'PUBLISHED',$6) RETURNING *`,
    ["Tech Conference", "Talks & workshops", "Convention Center", addDays(now, 14).toISOString(), 250, admin.rows[0].id]
  );

  // a couple bookings
  await pool.query(
    "INSERT INTO bookings (user_id, event_id, quantity, status) VALUES ($1,$2,2,'CONFIRMED')",
    [user.rows[0].id, e1.rows[0].id]
  );
  await pool.query("UPDATE events SET booked_count = booked_count + 2 WHERE id=$1", [e1.rows[0].id]);

  console.log("Seed complete");
}

seed().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
