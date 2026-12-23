const test = require("node:test");
const assert = require("node:assert/strict");

process.env.BREVO_API_KEY = "";
process.env.BREVO_SENDER_EMAIL = "";

const {
  sendVerificationOtpEmail,
  sendEmailVerificationLinkEmail,
} = require("../services/email.service");

test("mail helpers resolve without throwing when Brevo is not configured", async () => {
  await assert.doesNotReject(() =>
    sendVerificationOtpEmail({
      to: "user@example.com",
      otp: "123456",
      expiresInMinutes: 5,
    }),
  );

  await assert.doesNotReject(() =>
    sendEmailVerificationLinkEmail({
      to: "user@example.com",
      fullName: "Test User",
      verificationLink: "https://example.com/verify",
      expiresInMinutes: 30,
    }),
  );
});
