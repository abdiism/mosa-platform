import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../backend/src/app.ts';
import { closeDatabase, getDb } from '../backend/src/db/connection.ts';
import { resetRateLimits } from '../backend/src/security/rate-limit.ts';

interface AuthSessionContext {
  agent: ReturnType<typeof request.agent>;
  csrfToken: string;
}

async function createCsrfAgent(app: Express): Promise<AuthSessionContext> {
  const agent = request.agent(app);
  const res = await agent.get('/api/auth/session');
  expect(res.status).toBe(200);
  const csrfToken = res.body.data.csrfToken as string;
  expect(typeof csrfToken).toBe('string');
  return { agent, csrfToken };
}

async function loginAs(
  app: Express,
  email: string,
  password: string,
): Promise<AuthSessionContext> {
  const { agent, csrfToken } = await createCsrfAgent(app);
  const res = await agent
    .post('/api/auth/login')
    .set('x-csrf-token', csrfToken)
    .send({ email, password });
  expect(res.status).toBe(200);
  return { agent, csrfToken: res.body.data.csrfToken as string };
}

describe('MOSA Security Controls', () => {
  let app: Express;

  beforeEach(() => {
    resetRateLimits();
    app = createApp({ dbPath: ':memory:', disableRateLimit: false });
  });

  afterEach(() => {
    closeDatabase();
  });

  it('sets strict HTTP security headers and removes X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['cross-origin-opener-policy']).toBe('same-origin');
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('blocks state-changing requests missing CSRF token, mismatched CSRF, or untrusted Origin/Referer', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);

    const missingCsrf = await agent
      .post('/api/auth/login')
      .send({ email: 'student@mosa.local', password: 'MosaStudent!2026' });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toMatch(/^CSRF_/);

    const mismatchedCsrf = await agent
      .post('/api/auth/login')
      .set('x-csrf-token', 'A'.repeat(40))
      .send({ email: 'student@mosa.local', password: 'MosaStudent!2026' });
    expect(mismatchedCsrf.status).toBe(403);

    const evilOrigin = await agent
      .post('/api/auth/login')
      .set('Origin', 'https://evil-attacker.example')
      .set('x-csrf-token', csrfToken)
      .send({ email: 'student@mosa.local', password: 'MosaStudent!2026' });
    expect(evilOrigin.status).toBe(403);
    expect(evilOrigin.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');

    const evilReferer = await agent
      .post('/api/auth/login')
      .set('Referer', 'https://phish.example/steal')
      .set('x-csrf-token', csrfToken)
      .send({ email: 'student@mosa.local', password: 'MosaStudent!2026' });
    expect(evilReferer.status).toBe(403);
    expect(evilReferer.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');
  });

  it('uses HttpOnly session cookies, stores only SHA-256 token hashes in SQLite, and invalidates on logout', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);
    const loginRes = await agent
      .post('/api/auth/login')
      .set('x-csrf-token', csrfToken)
      .send({ email: 'student@mosa.local', password: 'MosaStudent!2026' });

    expect(loginRes.status).toBe(200);
    const setCookies = loginRes.headers['set-cookie'] as string[] | undefined;
    expect(setCookies).toBeDefined();
    const sidCookie = setCookies!.find((c) => c.startsWith('mosa_sid='));
    expect(sidCookie).toBeDefined();
    expect(sidCookie).toContain('HttpOnly');
    expect(sidCookie).toContain('SameSite=Lax');

    const rawSid = sidCookie!.split(';')[0].split('=')[1];
    const db = getDb();
    const rawMatch = db
      .prepare('SELECT token_hash FROM sessions WHERE token_hash = ?')
      .get(rawSid);
    expect(rawMatch).toBeUndefined();

    const userRow = db
      .prepare('SELECT password_hash FROM users WHERE email = ?')
      .get('student@mosa.local') as { password_hash: string };
    expect(userRow.password_hash).toMatch(/^scrypt\$/);

    const nextCsrf = loginRes.body.data.csrfToken as string;
    const logoutRes = await agent.post('/api/auth/logout').set('x-csrf-token', nextCsrf);
    expect(logoutRes.status).toBe(200);

    const checkSession = await agent.get('/api/auth/session');
    expect(checkSession.body.data.authenticated).toBe(false);
    expect(checkSession.body.data.user).toBeNull();
  });

  it('prevents privilege escalation on registration and enforces RBAC across seller & admin APIs', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);

    // Attempt to register directly as admin
    const adminRegister = await agent
      .post('/api/auth/register')
      .set('x-csrf-token', csrfToken)
      .send({
        name: 'Rogue Admin',
        email: 'rogue@mosa.local',
        password: 'StrongPassword123!',
        role: 'admin',
      });
    expect(adminRegister.status).toBe(400);

    // Guest blocked from private endpoints
    const guestSaved = await request(app).get('/api/saved');
    expect(guestSaved.status).toBe(401);
    const guestAdmin = await request(app).get('/api/admin/overview');
    expect(guestAdmin.status).toBe(401);

    // Customer blocked from seller and admin endpoints
    const student = await loginAs(app, 'student@mosa.local', 'MosaStudent!2026');
    const studentSeller = await student.agent.get('/api/seller/listings');
    expect(studentSeller.status).toBe(403);
    const studentAdmin = await student.agent.get('/api/admin/overview');
    expect(studentAdmin.status).toBe(403);

    // Seller blocked from admin endpoints
    const seller = await loginAs(app, 'seller.beauty@mosa.local', 'MosaSeller!2026');
    const sellerAdmin = await seller.agent.get('/api/admin/audit-logs');
    expect(sellerAdmin.status).toBe(403);
  });

  it('enforces strict IDOR protection on seller listings, bookings, and self-reviews', async () => {
    const beautySeller = await loginAs(app, 'seller.beauty@mosa.local', 'MosaSeller!2026');
    const foodSeller = await loginAs(app, 'seller.food@mosa.local', 'MosaSeller!2026');
    const student = await loginAs(app, 'student@mosa.local', 'MosaStudent!2026');

    const beautyListRes = await beautySeller.agent.get('/api/seller/listings');
    expect(beautyListRes.status).toBe(200);
    const approvedBeautyListing = beautyListRes.body.data.items.find(
      (item: { status: string }) => item.status === 'approved',
    );
    expect(approvedBeautyListing).toBeDefined();
    const beautyListingId = approvedBeautyListing.id as string;

    // Food seller cannot edit or delete Beauty seller's listing
    const idorPatch = await foodSeller.agent
      .patch(`/api/seller/listings/${beautyListingId}`)
      .set('x-csrf-token', foodSeller.csrfToken)
      .send({ title: 'Hijacked Listing' });
    expect(idorPatch.status).toBe(403);

    const idorDelete = await foodSeller.agent
      .delete(`/api/seller/listings/${beautyListingId}`)
      .set('x-csrf-token', foodSeller.csrfToken);
    expect(idorDelete.status).toBe(403);

    // Seller cannot self-approve a listing
    const selfApprove = await beautySeller.agent
      .patch(`/api/seller/listings/${beautyListingId}`)
      .set('x-csrf-token', beautySeller.csrfToken)
      .send({ status: 'approved' });
    expect(selfApprove.status).toBe(400);

    // Seller cannot review own listing
    const selfReview = await beautySeller.agent
      .post('/api/reviews')
      .set('x-csrf-token', beautySeller.csrfToken)
      .send({ listingId: beautyListingId, rating: 5, comment: 'Five stars from myself!' });
    expect(selfReview.status).toBe(403);

    // Customer creates booking, cannot accept it themselves, and other seller cannot modify it
    const bookRes = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId: beautyListingId,
        preferredDate: 'Saturday 15:00',
        notes: 'Knotless braids please',
        contactChannel: 'Telegram @tariq',
      });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.id as string;

    const studentAccept = await student.agent
      .patch(`/api/bookings/${bookingId}/status`)
      .set('x-csrf-token', student.csrfToken)
      .send({ status: 'accepted' });
    expect(studentAccept.status).toBe(403);

    const wrongSellerAccept = await foodSeller.agent
      .patch(`/api/bookings/${bookingId}/status`)
      .set('x-csrf-token', foodSeller.csrfToken)
      .send({ status: 'accepted' });
    expect(wrongSellerAccept.status).toBe(403);

    // Customer cannot abuse seller-only no_show status; seller cannot abuse customer-only unfulfilled on pending
    const studentNoShow = await student.agent
      .patch(`/api/bookings/${bookingId}/status`)
      .set('x-csrf-token', student.csrfToken)
      .send({ status: 'no_show' });
    expect(studentNoShow.status).toBe(403);
  });

  it('rejects XSS URLs (javascript:, data:, //) and neutralizes SQLi search payloads', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);

    for (const badUrl of [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      '//evil.example/redirect',
    ]) {
      const res = await agent
        .post('/api/placements/inquiries')
        .set('x-csrf-token', csrfToken)
        .send({
          slotKey: 'rail_grid_open_1',
          businessName: 'Test Biz',
          contactName: 'Tester',
          contactEmail: 'test@example.com',
          targetUrl: badUrl,
          pitch: 'Sponsoring the MOSA campus directory for 4 weeks.',
          budgetTier: '2 weeks',
        });
      expect(res.status).toBe(400);
    }

    // Admin slot update also blocks javascript: URL
    const admin = await loginAs(app, 'admin@mosa.local', 'MosaAdmin!2026');
    const badSlotUrl = await admin.agent
      .patch('/api/admin/placements/slots/grid-open-brand-1')
      .set('x-csrf-token', admin.csrfToken)
      .send({ ctaUrl: 'javascript:alert(document.cookie)' });
    expect(badSlotUrl.status).toBe(400);

    // Profile avatarUrl blocks javascript: / data: XSS URLs
    const badAvatar = await admin.agent
      .patch('/api/auth/profile')
      .set('x-csrf-token', admin.csrfToken)
      .send({ avatarUrl: 'javascript:alert(1)' });
    expect(badAvatar.status).toBe(400);

    // SQLi search attempts must return cleanly with 0 injection impact
    const sqliRes = await request(app).get('/api/listings').query({
      q: "' OR 1=1 --; DROP TABLE listings; %",
    });
    expect(sqliRes.status).toBe(200);
    expect(sqliRes.body.data.items).toEqual([]);

    // Confirm listings table intact
    const normalRes = await request(app).get('/api/listings');
    expect(normalRes.status).toBe(200);
    expect(normalRes.body.data.items.length).toBeGreaterThanOrEqual(24);
  });

  it('never leaks user emails or password hashes in public endpoints and redacts 404 errors', async () => {
    const res = await request(app).get('/api/listings');
    expect(res.status).toBe(200);
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('password_hash');
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain('@mosa.local');

    const notFound = await request(app).get('/api/nonexistent-endpoint');
    expect(notFound.status).toBe(404);
    expect(notFound.body.ok).toBe(false);
    expect(notFound.body.error.code).toBe('NOT_FOUND');
    expect(JSON.stringify(notFound.body)).not.toContain('C:\\');
  });

  it('enforces auth rate limiting with 429 and Retry-After header', async () => {
    const { agent, csrfToken } = await createCsrfAgent(app);

    let lastStatus = 0;
    let retryAfter: string | undefined;
    for (let i = 0; i < 16; i += 1) {
      const res = await agent
        .post('/api/auth/login')
        .set('x-csrf-token', csrfToken)
        .send({ email: 'student@mosa.local', password: 'WrongPassword!' });
      lastStatus = res.status;
      retryAfter = res.headers['retry-after'];
      if (lastStatus === 429) break;
    }

    expect(lastStatus).toBe(429);
    expect(retryAfter).toBeDefined();
  });
});
