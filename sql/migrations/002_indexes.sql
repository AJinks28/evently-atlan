-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events (starts_at);
CREATE INDEX IF NOT EXISTS idx_events_status ON events (status);
CREATE INDEX IF NOT EXISTS idx_bookings_event_status ON bookings (event_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_waitlist_event_status ON waitlist_entries (event_id, status, position);
