// @ts-nocheck
const request = require("supertest");
const app = require("../src/app").default;

describe("Bookings Endpoints", () => {
  let token;
  let eventId;

  beforeAll(async () => {
    // Register and login user
    await request(app)
      .post("/auth/register")
      .send({ email: "booker@example.com", name: "Booker", password: "secret123" });
    const loginRes = await request(app)
      .post("/auth/login")
      .send({ email: "booker@example.com", password: "secret123" });
    token = loginRes.body.token;
    // Create event (admin)
    // You may need to seed an admin and get admin token for this step
    // For now, assume an event exists and fetch its id
    const eventsRes = await request(app).get("/events");
    eventId = eventsRes.body[0]?.id;
  });

  it("should book a ticket with seat selection", async () => {
    const seatsRes = await request(app)
      .get(`/events/${eventId}/seats`)
      .set("Authorization", `Bearer ${token}`);
    const seat = seatsRes.body.available_seats[0];
    const res = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({ event_id: eventId, quantity: 1, seats: [seat], waitlist_if_full: true });
    expect([201, 202]).toContain(res.statusCode);
  });

  it("should get booking history", async () => {
    const res = await request(app)
      .get("/bookings")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
