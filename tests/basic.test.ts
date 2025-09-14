// @ts-nocheck
const request = require("supertest");
const app = require("../src/app").default;

describe("Health Endpoint", () => {
  it("should return OK", async () => {
    const res = await request(app).get("/healthz");
    expect(res.statusCode).toBe(200);
  });
});

describe("Auth Endpoints", () => {
  it("should register a user", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "test@example.com", name: "Test", password: "secret123" });
    expect(res.statusCode).toBe(201);
  });

  it("should login a user", async () => {
    await request(app)
      .post("/auth/register")
      .send({ email: "test2@example.com", name: "Test2", password: "secret123" });
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "test2@example.com", password: "secret123" });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("token");
  });
});
