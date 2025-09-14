# Evently — Scalable Ticketing Backend (Express + TypeScript + PostgreSQL)

A production-ready backend for large-scale event ticketing. Features:
- **Race-free booking** using transactional row locks and atomic counters.
- **Seat-level booking**: Users select specific seats for events.
- **Waitlist system**: Users can join a waitlist when events are full; auto-promotion on cancellation.
- **Notifications**: Users are notified when promoted from the waitlist.
- **Advanced analytics**: Most-booked events, cancellation rates, daily booking stats.
- **Clean REST APIs** for users and admins.
- **OpenAPI** + **Docker** + **SQL migrations** + **Mermaid** diagrams.

---

## Quickstart (Local)

Requirements: Node 20+, Docker, Docker Compose

```bash
git clone <your-repo-url>
cd evently-backend
cp .env.example .env

# Start Postgres and API
docker compose up --build
# The API will run on http://localhost:8080 and run SQL migrations automatically
```

Seed an admin helper:
```bash
curl -X POST http://localhost:8080/admin/seed-admin
# Login to get a JWT
curl -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@evently.local","password":"admin123"}'
```

Create a user and book:
```bash
# Register
curl -X POST http://localhost:8080/auth/register -H "Content-Type: application/json" \
  -d '{"email":"me@example.com","name":"Me","password":"secret123"}'
# Login to get JWT, then:
curl http://localhost:8080/events
# Book with seat selection
curl -X POST http://localhost:8080/bookings -H "Authorization: Bearer <JWT>" -H "Content-Type: application/json" \
  -d '{"event_id":"<event-uuid>","quantity":1,"seats":["A1"],"waitlist_if_full":true}'
```

> Health check: `GET /healthz`

---

## Features

- **Browse events**: `GET /events`
- **Book/cancel tickets**: `POST /bookings`, `DELETE /bookings/:id` (with seat selection)
- **View booking history**: `GET /bookings`
- **Waitlist**: Auto-enroll and promote users when events are full/cancelled
- **Seat-level booking**: Select seats for each booking
- **Notifications**: `GET /bookings/notifications` for waitlist promotions
- **Analytics**: `/analytics/most-booked-events`, `/analytics/cancellation-rates`, `/analytics/daily-booking-stats`

---

## Concurrency & Oversell Prevention

Every booking/cancellation wraps in a DB transaction and locks the relevant event row and seat rows. Row-level locks serialize all writers per event and seat, preventing overselling and double-booking.

---

## Scalability Notes

- **DB**: Indexes, connection pooling, read replicas for analytics/events list.
- **Caching**: Redis for event lists (optional).
- **Sharding**: Partition bookings for scale.
- **HTTP**: Rate limits, gzip, CDN support.
- **Observability**: Structured logs, metrics, slow-query logging.
- **Fault tolerance**: Idempotent cancellation, transactional integrity, waitlist.

---

## API

OpenAPI spec: [`openapi.yaml`](./openapi.yaml)

Key endpoints:
- `POST /auth/register`, `POST /auth/login`
- `GET /events`, `GET /events/:id`
- `GET /events/:eventId/seats` (available seats)
- `POST /bookings` (JWT, seat selection), `DELETE /bookings/:id` (JWT), `GET /bookings` (JWT)
- `GET /bookings/waitlist` (JWT)
- `GET /bookings/notifications` (JWT)
- `POST /events` (admin), `PATCH /events/:id` (admin), `DELETE /events/:id` (admin)
- `GET /admin/events` (admin), `GET /analytics/*` (admin)

---

## Data Model

See Mermaid ER diagram in [`diagrams/er.mmd`](./diagrams/er.mmd).

Entities:
- `users`, `events`, `bookings`, `waitlist`, `seats`, `notifications`

---

## Deployment

1. Create a Postgres instance.
2. Add environment variables:
   - `DATABASE_URL`, `JWT_SECRET`, `PORT`
3. Build & run:
   - Docker or Node buildpacks
   - Build: `npm ci && npm run build`
   - Start: `npm run migrate:up && npm start`
4. Health check: `/healthz`

---

## Stretch Goals & Ideas

- **Idempotency keys** for booking
- **Rate-limited fair queue** for booking path
- **Webhooks/email** for notifications

---

## Dev Tips

- Run migrations: `npm run migrate:up`
- Seed sample data: `npm run seed`
- Logs: structured with Pino
- Load testing: k6/Artillery

---

## Video Walkthrough Script

1. Intro & goals
2. API demo: events, booking, waitlist, seat selection, cancellation, analytics
3. Design: concurrency, schema, analytics
4. Scalability: indexes, replicas, cache
5. Wrap: limitations & roadmap

---

**Enjoy!** 🎟️
