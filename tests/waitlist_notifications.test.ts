// @ts-nocheck
const request = require("supertest");
const app = require("../src/app").default;

describe("Waitlist & Notifications Endpoints", () => {
  let token;

  beforeAll(async () => {
    await request(app)
      .post("/auth/register")
      .send({ email: "waiter@example.com", name: "Waiter", password: "secret123" });
    const loginRes = await request(app)
      .post("/auth/login")
      .send({ email: "waiter@example.com", password: "secret123" });
    token = loginRes.body.token;
  });

  it("should get waitlist entries", async () => {
    const res = await request(app)
      .get("/bookings/waitlist")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("should get notifications", async () => {
    const res = await request(app)
      .get("/bookings/notifications")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
