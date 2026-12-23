const PAYSTACK_API_URL = 'https://api.paystack.co';

const requestPaystack = async (path, options = {}) => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY || process.env.PSSECRET || '';
  const response = await fetch(`${PAYSTACK_API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const result = await response.json();
  if (!response.ok && result?.status) {
    return { ...result, status: false };
  }
  return result;
};

module.exports = {
  initializeTransaction: (payload) => requestPaystack('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  verifyTransaction: (reference) => requestPaystack(
    `/transaction/verify/${encodeURIComponent(reference)}`
  ),
};
