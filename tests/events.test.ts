// @ts-nocheck
const request = require("supertest");
const app = require("../src/app").default;

describe("Events Endpoints", () => {
  it("should list events", async () => {
    const res = await request(app).get("/events");
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
