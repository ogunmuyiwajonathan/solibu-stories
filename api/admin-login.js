import { handleAdminLogin } from '../scripts/admin-login-handler.mjs';

// Vercel Node function. Reads ADMIN_PASSWORD from Vercel env (server-side only)
// and asks Convex to create an admin session. Never bundled into the SPA.
export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let password;
  try {
    const body =
      typeof request.body === 'string' ? JSON.parse(request.body) : request.body;
    password = body?.password;
  } catch {
    response.status(400).json({ error: 'Invalid request.' });
    return;
  }

  const forwarded = request.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0] : undefined)?.trim() ||
    request.socket?.remoteAddress ||
    'unknown';

  const result = await handleAdminLogin({
    password,
    convexUrl: process.env.CONVEX_URL || process.env.VITE_CONVEX_URL,
    adminPassword: process.env.ADMIN_PASSWORD,
    bridgeSecret: process.env.ADMIN_SESSION_SECRET,
    ip,
  });

  response.status(result.status).json(result.body);
}
