import { createHash, timingSafeEqual } from 'node:crypto';
import { ConvexHttpClient } from 'convex/browser';

// Shared by the Vercel function (production) and the Vite dev-server middleware
// (local). The password is only ever read from server-side process.env.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

// Per-process limiter: good enough for a single small deployment, not a
// distributed guarantee. Convex also rate-limits at the platform boundary.
const failures = new Map();

function digest(value) {
  return createHash('sha256').update(value, 'utf8').digest();
}

function passwordMatches(submitted, expected) {
  if (typeof submitted !== 'string') return false;
  const a = digest(submitted);
  const b = digest(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function handleAdminLogin({
  password,
  convexUrl,
  adminPassword,
  bridgeSecret,
  ip = 'unknown',
}) {
  if (!adminPassword || !bridgeSecret || !convexUrl) {
    return {
      status: 503,
      body: {
        error:
          'Admin login is not configured. Set ADMIN_PASSWORD, ADMIN_SESSION_SECRET and CONVEX_URL.',
      },
    };
  }

  const now = Date.now();
  let state = failures.get(ip);
  if (!state || now >= state.resetAt) {
    state = { count: 0, resetAt: now + WINDOW_MS };
    failures.set(ip, state);
  }
  if (state.count >= MAX_FAILURES) {
    return {
      status: 429,
      body: { error: 'Too many attempts. Please wait a few minutes.' },
    };
  }

  if (!passwordMatches(password, adminPassword)) {
    state.count += 1;
    return { status: 401, body: { error: 'Incorrect password.' } };
  }

  try {
    const client = new ConvexHttpClient(convexUrl);
    const result = await client.mutation('admin:createPasswordSession', {
      bridgeSecret,
    });
    return { status: 200, body: result };
  } catch (error) {
    // Detail stays in the server log; the browser only gets a plain message.
    console.error('[admin-login] Could not create admin session:', error?.message ?? error);
    return {
      status: 502,
      body: { error: 'Could not start the admin session. Please try again.' },
    };
  }
}
