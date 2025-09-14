// @ts-nocheck
const request = require("supertest");
const app = require("../src/app").default;

describe("Analytics Endpoints", () => {
  let token: string;

  beforeAll(async () => {
    // Register and login as admin if needed
    // For now, assume a valid token
    await request(app)
      .post("/auth/register")
      .send({ email: "admin@example.com", name: "Admin", password: "admin123" });
    const loginRes = await request(app)
      .post("/auth/login")
      .send({ email: "admin@example.com", password: "admin123" });
    token = loginRes.body.token;
  });

  it("should get most-booked events", async () => {
    const res = await request(app)
      .get("/analytics/most-booked-events")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("should get cancellation rates", async () => {
    const res = await request(app)
      .get("/analytics/cancellation-rates")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("should get daily booking stats", async () => {
    const res = await request(app)
      .get("/analytics/daily-booking-stats")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
