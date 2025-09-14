# Evently Backend — Design & Documentation

## Major Design Decisions & Trade-offs

- **Concurrency Handling:**
  - All booking and cancellation operations use PostgreSQL transactions and row-level locks (`SELECT ... FOR UPDATE`) to prevent overselling and race conditions.
  - Seat-level booking locks seat rows to prevent double-booking.
  - Waitlist promotion is handled atomically within the same transaction as cancellation.

- **Database Schema:**
  - Core tables: `users`, `events`, `bookings`, `waitlist`, `seats`, `notifications`.
  - Relationships and constraints are enforced via foreign keys and unique indexes.
  - See ER diagram in `diagrams/er.mmd`.

- **Scalability & Fault Tolerance:**
  - Indexes on key columns for fast lookups.
  - Connection pooling (PgBouncer recommended).
  - Read replicas for analytics and event listing.
  - Redis caching for event lists (optional).
  - Idempotent cancellation and transactional updates ensure data integrity.

- **API Design:**
  - RESTful endpoints for all features.
  - JWT-based authentication for users and admins.
  - Proper error handling and status codes (400, 401, 403, 404, 409).
  - OpenAPI spec in `openapi.yaml`.

- **Creative Features & Optimizations:**
  - Seat-level booking for all events.
  - Waitlist system with auto-promotion and notifications.
  - Advanced analytics endpoints for admins.
  - Notification system for waitlist promotions.

## API Documentation

- **User Endpoints:**
  - `GET /events`: List events
  - `GET /events/:eventId/seats`: List available seats for an event
  - `POST /bookings`: Book tickets (requires seat selection)
  - `DELETE /bookings/:id`: Cancel booking
  - `GET /bookings`: View booking history
  - `GET /bookings/waitlist`: View waitlist status
  - `GET /bookings/notifications`: View notifications

- **Admin Endpoints:**
  - `POST /events`, `PATCH /events/:id`, `DELETE /events/:id`: Manage events
  - `GET /analytics/most-booked-events`: Top events
  - `GET /analytics/cancellation-rates`: Cancellation rates
  - `GET /analytics/daily-booking-stats`: Daily stats

## How Scalability & Fault Tolerance Are Addressed

- **Concurrency:** Row-level locks and transactions serialize bookings and cancellations.
- **Scalability:** Indexes, connection pooling, caching, and read replicas.
- **Fault Tolerance:** Idempotent operations, transactional integrity, and waitlist fallback.

## How to Run Locally

1. Clone repo and copy `.env.example` to `.env`.
2. Start with Docker Compose: `docker compose up --build`
3. API runs at `http://localhost:8080`
4. Run migrations and seed data as needed.

## See Also
- Architecture diagram: `diagrams/architecture.mmd`
- ER diagram: `diagrams/er.mmd`
- OpenAPI spec: `openapi.yaml`

---

For more details, see the README and diagrams in the repo.
