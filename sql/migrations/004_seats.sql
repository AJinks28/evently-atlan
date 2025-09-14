-- Migration for seats table
CREATE TABLE IF NOT EXISTS seats (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    seat_number VARCHAR(32) NOT NULL,
    is_booked BOOLEAN NOT NULL DEFAULT FALSE,
    booked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    booked_at TIMESTAMP
);

-- Ensure seat_number is unique per event
CREATE UNIQUE INDEX IF NOT EXISTS idx_seat_event_seat_number ON seats(event_id, seat_number);

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_seats_event_id ON seats(event_id);
