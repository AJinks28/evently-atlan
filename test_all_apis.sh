#!/bin/bash

BASE_URL="http://localhost:8080"

# Health Check
echo "== Health Check =="
curl -s -w "\nStatus: %{http_code}\n" "$BASE_URL/healthz"

echo "== Register User =="
curl -s -w "\nStatus: %{http_code}\n" -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"curltest@example.com","name":"CurlTest","password":"secret123"}'

echo "== Login User =="
LOGIN_RES=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"curltest@example.com","password":"secret123"}')
TOKEN=$(echo "$LOGIN_RES" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
echo "$LOGIN_RES"
echo "Token: $TOKEN"

echo "== List Events =="
curl -s -w "\nStatus: %{http_code}\n" "$BASE_URL/events"

echo "== Create Event (admin) =="
curl -s -w "\nStatus: %{http_code}\n" -X POST "$BASE_URL/admin/events" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Curl Event","starts_at":"2025-12-31T18:00:00Z","capacity":100}'

echo "== Book Event =="
curl -s -w "\nStatus: %{http_code}\n" -X POST "$BASE_URL/bookings" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"event_id":1,"quantity":1,"waitlist_if_full":false,"seats":["A1"]}'

echo "== Get Booking History =="
curl -s -w "\nStatus: %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$BASE_URL/bookings"

echo "== Get Analytics (admin) =="
curl -s -w "\nStatus: %{http_code}\n" -H "Authorization: Bearer $TOKEN" "$BASE_URL/admin/analytics/summary"
