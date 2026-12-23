const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const getBrevoConfig = () => ({
  apiKey: String(process.env.BREVO_API_KEY || '').trim(),
  senderEmail: String(process.env.BREVO_SENDER_EMAIL || '').trim(),
  senderName: String(process.env.BREVO_SENDER_NAME || 'DevPortix').trim(),
});

const isBrevoConfigured = () => {
  const { apiKey, senderEmail } = getBrevoConfig();
  return Boolean(apiKey && senderEmail);
};

const sendEmail = async ({ to, subject, text, html }) => {
  const { apiKey, senderEmail, senderName } = getBrevoConfig();
  if (!apiKey || !senderEmail) {
    throw new Error('Brevo is not configured. Set BREVO_API_KEY and BREVO_SENDER_EMAIL.');
  }

  const recipients = (Array.isArray(to) ? to : [to]).map((recipient) =>
    typeof recipient === 'string' ? { email: recipient } : recipient,
  );
  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: senderName },
      to: recipients,
      subject,
      ...(text ? { textContent: text } : {}),
      ...(html ? { htmlContent: html } : {}),
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || `Brevo email request failed (${response.status})`);
    error.statusCode = response.status;
    throw error;
  }
  return payload;
};

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[character]));

const sendVerificationOtpEmail = async ({ to, otp, expiresInMinutes }) => {
  if (!isBrevoConfigured()) {
    console.warn('[email-service] Brevo is not configured; skipping verification OTP email delivery');
    return { skipped: true, reason: 'brevo-not-configured', to, otp, expiresInMinutes };
  }

  const text = `Your DevPortix verification code is: ${otp}. It expires in ${expiresInMinutes} minutes.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#101828"><h2>DevPortix Verification Code</h2><p>Use the code below to continue your registration.</p><div style="margin:24px 0;padding:16px 20px;border-radius:12px;background:#f4f7fb;font-size:32px;font-weight:700;letter-spacing:8px;text-align:center">${escapeHtml(otp)}</div><p>This code expires in ${escapeHtml(expiresInMinutes)} minutes. If you did not request it, you can ignore this email.</p></div>`;
  await sendEmail({ to, subject: 'DevPortix Verification Code', text, html });
  return { skipped: false, to };
};

const sendEmailVerificationLinkEmail = async ({ to, fullName, verificationLink, expiresInMinutes }) => {
  if (!isBrevoConfigured()) {
    console.warn('[email-service] Brevo is not configured; skipping email verification link delivery');
    return { skipped: true, reason: 'brevo-not-configured', to, fullName, verificationLink, expiresInMinutes };
  }

  const safeName = escapeHtml(String(fullName || 'there').trim() || 'there');
  const safeLink = escapeHtml(verificationLink);
  const subject = 'Verify your DevPortix email';
  const text = `Hi ${fullName || 'there'}, verify your DevPortix account by opening this link: ${verificationLink}. This link expires in ${expiresInMinutes} minutes.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#101828"><h2>Verify your email</h2><p>Hi ${safeName}, thanks for creating your DevPortix account.</p><p>Click the link below to verify your email address and unlock sign in.</p><p><a href="${safeLink}">Verify Email</a></p><p>This link expires in ${escapeHtml(expiresInMinutes)} minutes.</p></div>`;
  await sendEmail({ to, subject, text, html });
  return { skipped: false, to };
};

module.exports = {
  isBrevoConfigured,
  sendEmail,
  sendEmailVerificationLinkEmail,
  sendVerificationOtpEmail,
};
