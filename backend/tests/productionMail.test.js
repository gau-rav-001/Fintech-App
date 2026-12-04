const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const test = require("node:test");

process.env.NODE_ENV = "production";
process.env.EMAIL_MODE = "real";
process.env.EMAIL_FROM = "SmartFinance <sender@example.invalid>";
process.env.RESEND_API_KEY = randomBytes(32).toString("hex");

const User = require("../models/User");
const { login } = require("../controllers/authController");
const { verifyOTP } = require("../utils/otp");

function loginResponse() {
  return {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("production login sends OTP through Resend without returning the code", async t => {
  const email = "customer@example.invalid";
  t.mock.method(User, "findByEmailWithPassword", async () => ({ provider: "email", fullName: "Customer" }));
  t.mock.method(User, "comparePassword", async () => true);
  const delivery = t.mock.method(globalThis, "fetch", async () => Response.json({ id: "test-message" }));

  const result = loginResponse();
  await login({ body: { email, password: "fixture" } }, result);

  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.data, { email, requiresOTP: true });
  assert.equal(delivery.mock.callCount(), 1);
  const [url, request] = delivery.mock.calls[0].arguments;
  assert.equal(url, "https://api.resend.com/emails");
  assert.equal(request.method, "POST");
  assert.equal(request.headers.Authorization, `Bearer ${process.env.RESEND_API_KEY}`);
  const body = JSON.parse(request.body);
  assert.equal(body.from, process.env.EMAIL_FROM);
  assert.deepEqual(body.to, [email]);
  const otp = body.text.match(/\b\d{6}\b/)[0];
  assert.equal((await verifyOTP(email, otp)).valid, true);
});

test("production login returns a retryable error when mail delivery is rejected", async t => {
  const email = "mail-failure@example.invalid";
  t.mock.method(User, "findByEmailWithPassword", async () => ({ provider: "email", fullName: "Customer" }));
  t.mock.method(User, "comparePassword", async () => true);
  t.mock.method(globalThis, "fetch", async () => Response.json({ message: "provider detail" }, { status: 403 }));

  const result = loginResponse();
  await login({ body: { email, password: "fixture" } }, result);

  assert.equal(result.statusCode, 503);
  assert.deepEqual(result.body, {
    success: false,
    message: "OTP delivery is temporarily unavailable. Please try again.",
  });
  assert.equal((await verifyOTP("demo@smartfinance.in", "123456")).valid, false);
});
