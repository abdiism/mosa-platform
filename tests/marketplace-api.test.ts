import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import {
  CUSTOMER_INTENTIONS,
  LAUNCH_12_CATEGORIES,
  MARKETPLACES_META,
} from '../shared/index.ts';
import { createApp } from '../backend/src/app.ts';
import { closeDatabase } from '../backend/src/db/connection.ts';
import { resetRateLimits } from '../backend/src/security/rate-limit.ts';

async function loginAs(app: Express, email: string, password: string) {
  const agent = request.agent(app);
  const sess = await agent.get('/api/auth/session');
  const csrfToken = sess.body.data.csrfToken as string;
  const login = await agent
    .post('/api/auth/login')
    .set('x-csrf-token', csrfToken)
    .send({ email, password });
  expect(login.status).toBe(200);
  return { agent, csrfToken: login.body.data.csrfToken as string };
}

describe('MOSA Marketplace & Discovery API', () => {
  let app: Express;

  beforeEach(() => {
    resetRateLimits();
    app = createApp({ dbPath: ':memory:', disableRateLimit: true });
  });

  afterEach(() => {
    closeDatabase();
  });

  it('serves approved listings across all 6 marketplaces, 3 location hubs, communities, and intentions', async () => {
    const countsRes = await request(app).get('/api/listings/counts');
    expect(countsRes.status).toBe(200);
    const counts = countsRes.body.data;
    expect(counts.totalApproved).toBeGreaterThanOrEqual(24);

    for (const mp of MARKETPLACES_META) {
      expect(counts.byMarketplace[mp.slug]).toBeGreaterThanOrEqual(4);
      const res = await request(app).get('/api/listings').query({ marketplace: mp.slug });
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(4);
      expect(
        res.body.data.items.every((item: { status: string }) => item.status === 'approved'),
      ).toBe(true);
    }

    for (const hub of ['rudn', 'belyaevo', 'moscow'] as const) {
      expect(counts.byLocationHub[hub]).toBeGreaterThan(0);
      const res = await request(app).get('/api/listings').query({ locationHub: hub });
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBeGreaterThan(0);
    }

    const nigeriaRes = await request(app)
      .get('/api/listings')
      .query({ community: 'nigerian' });
    expect(nigeriaRes.status).toBe(200);
    expect(nigeriaRes.body.data.items.length).toBeGreaterThan(0);

    for (const intent of CUSTOMER_INTENTIONS.slice(0, 5)) {
      const intentRes = await request(app)
        .get('/api/listings')
        .query({ intention: intent.slug });
      expect(intentRes.status).toBe(200);
      expect(intentRes.body.data.items.length).toBeGreaterThan(0);
    }

    for (const cat of LAUNCH_12_CATEGORIES) {
      expect(counts.byLaunchCategory[cat.id]).toBeGreaterThanOrEqual(1);
    }
  });

  it('supports the full Seller -> Admin Moderation -> Customer Save -> Booking -> Review flow', async () => {
    const seller = await loginAs(app, 'seller.beauty@mosa.local', 'MosaSeller!2026');
    const admin = await loginAs(app, 'admin@mosa.local', 'MosaAdmin!2026');
    const student = await loginAs(app, 'student@mosa.local', 'MosaStudent!2026');

    // 1. Seller creates a new listing (must start pending)
    const createRes = await seller.agent
      .post('/api/seller/listings')
      .set('x-csrf-token', seller.csrfToken)
      .send({
        marketplace: 'beauty',
        categoryGroup: 'hair',
        subcategory: 'African braiding',
        title: 'Goddess Locs Campus Express',
        titleRu: 'Бокс-брейды и локи у кампуса',
        summary: 'Fast neat locs & braids 5 min walk from RUDN main gate.',
        description:
          'Clean private studio near Miklukho-Maklaya with hair extensions included.',
        priceRub: 3200,
        priceUnit: 'session',
        actionMode: 'book',
        locationHub: 'rudn',
        locationZone: 'Miklukho-Maklaya',
        languages: ['English', 'French'],
        communities: ['nigerian', 'pan-african'],
        intentions: ['change-hairstyle', 'graduating'],
        tags: ['locs', 'braids'],
        launchPriorityCategory: 'african-braiding',
      });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.data.id as string;
    expect(createRes.body.data.status).toBe('pending');

    // Hidden from public until approved
    const publicBefore = await request(app).get(`/api/listings/${createdId}`);
    expect(publicBefore.status).toBe(404);

    // 2. Admin approves & features the listing
    const approveRes = await admin.agent
      .patch(`/api/admin/listings/${createdId}/moderate`)
      .set('x-csrf-token', admin.csrfToken)
      .send({ status: 'approved', featured: true });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('approved');
    expect(approveRes.body.data.featured).toBe(true);

    // Now visible publicly
    const publicAfter = await request(app).get(`/api/listings/${createdId}`);
    expect(publicAfter.status).toBe(200);

    // 3. Student saves listing, books it, seller accepts, student reviews
    const saveRes = await student.agent
      .post(`/api/saved/${createdId}`)
      .set('x-csrf-token', student.csrfToken);
    expect(saveRes.status).toBe(201);

    const savedListRes = await student.agent.get('/api/saved');
    expect(savedListRes.body.data.listingIds).toContain(createdId);

    const bookRes = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId: createdId,
        preferredDate: 'Friday 14:00',
        notes: 'Medium waist length',
        contactChannel: 'Telegram @tariq',
      });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data.id as string;

    const acceptRes = await seller.agent
      .patch(`/api/bookings/${bookingId}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'accepted' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');

    const reviewRes = await student.agent
      .post('/api/reviews')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId: createdId,
        rating: 5,
        comment: 'Super neat work and very close to the dorms!',
      });
    expect(reviewRes.status).toBe(201);
    expect(reviewRes.body.data.ratingAvg).toBe(5);
    expect(reviewRes.body.data.ratingCount).toBe(1);
  });

  it('supports sponsored ad slots, click tracking, inquiries, and admin slot fulfillment', async () => {
    const anon = request.agent(app);
    const sess = await anon.get('/api/auth/session');
    const csrf = sess.body.data.csrfToken as string;

    const slotsRes = await anon.get('/api/placements/slots');
    expect(slotsRes.status).toBe(200);
    expect(slotsRes.body.data.items.length).toBeGreaterThanOrEqual(8);

    const clickRes = await anon
      .post('/api/placements/slots/featured-rudn-global-hub/click')
      .set('x-csrf-token', csrf);
    expect(clickRes.status).toBe(200);
    expect(clickRes.body.data.clicks).toBeGreaterThanOrEqual(1);

    const inqRes = await anon
      .post('/api/placements/inquiries')
      .set('x-csrf-token', csrf)
      .send({
        slotKey: 'grid-open-brand-1',
        businessName: 'Lagos Spice Express',
        contactName: 'Tunde',
        contactEmail: 'tunde@lagosspice.example',
        targetUrl: 'https://lagosspice.example',
        pitch: 'Authentic Nigerian spices & plantains near RUDN campus.',
        budgetTier: '4 weeks',
      });
    expect(inqRes.status).toBe(201);
    const inquiryId = inqRes.body.data.id as string;

    const admin = await loginAs(app, 'admin@mosa.local', 'MosaAdmin!2026');
    const approveInq = await admin.agent
      .patch(`/api/admin/placements/inquiries/${inquiryId}`)
      .set('x-csrf-token', admin.csrfToken)
      .send({ status: 'approved' });
    expect(approveInq.status).toBe(200);
    expect(approveInq.body.data.status).toBe('approved');

    const fillSlot = await admin.agent
      .patch('/api/admin/placements/slots/grid-open-brand-1')
      .set('x-csrf-token', admin.csrfToken)
      .send({
        status: 'occupied',
        advertiserName: 'Lagos Spice Express',
        tagline: 'Plantains, suya & spices 5 min from RUDN',
        taglineRu: 'Плантаны и специи у РУДН',
        badgeText: 'SPONSOR',
        ctaUrl: 'https://lagosspice.example',
        iconEmoji: '🌶️',
      });
    expect(fillSlot.status).toBe(200);
    expect(fillSlot.body.data.status).toBe('occupied');
    expect(fillSlot.body.data.advertiserName).toBe('Lagos Spice Express');

    const auditRes = await admin.agent.get('/api/admin/audit-logs');
    expect(auditRes.status).toBe(200);
    expect(
      auditRes.body.data.items.some(
        (log: { eventType: string }) => log.eventType === 'AD_SLOT_UPDATED',
      ),
    ).toBe(true);
  });

  it('tracks 0-100 credibility scores for both buyers and sellers across cancellations, non-delivery, and completions', async () => {
    const seller = await loginAs(app, 'seller.beauty@mosa.local', 'MosaSeller!2026');
    const student = await loginAs(app, 'student@mosa.local', 'MosaStudent!2026');

    const listingId = 'lst_beauty_01';

    // 1. Both start at 100
    const buyerInit = await student.agent.get('/api/credibility/me');
    const sellerInit = await seller.agent.get('/api/credibility/me');
    expect(buyerInit.body.data.score).toBe(100);
    expect(sellerInit.body.data.score).toBe(100);

    // 2. Customer cancels pending booking -> -5 (95)
    const b1 = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId,
        preferredDate: 'Monday 12:00',
        notes: 'Test pending cancel',
        contactChannel: 'Telegram @tariq',
      });
    expect(b1.status).toBe(201);
    const c1 = await student.agent
      .patch(`/api/bookings/${b1.body.data.id}/status`)
      .set('x-csrf-token', student.csrfToken)
      .send({ status: 'cancelled' });
    expect(c1.status).toBe(200);
    expect(c1.body.data.customerCredibilityScore).toBe(95);

    // Cannot cancel same terminal booking twice to farm/drain points
    const c1Again = await student.agent
      .patch(`/api/bookings/${b1.body.data.id}/status`)
      .set('x-csrf-token', student.csrfToken)
      .send({ status: 'cancelled' });
    expect(c1Again.status).toBe(409);

    // 3. Seller accepts booking, then customer cancels accepted -> -10 (85)
    const b2 = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId,
        preferredDate: 'Tuesday 14:00',
        notes: 'Test late cancel',
        contactChannel: 'Telegram @tariq',
      });
    await seller.agent
      .patch(`/api/bookings/${b2.body.data.id}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'accepted' });
    const c2 = await student.agent
      .patch(`/api/bookings/${b2.body.data.id}/status`)
      .set('x-csrf-token', student.csrfToken)
      .send({ status: 'cancelled' });
    expect(c2.body.data.customerCredibilityScore).toBe(85);

    // 4. Seller cancels incoming booking -> seller -8 (92)
    const b3 = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId,
        preferredDate: 'Wednesday 15:00',
        notes: 'Test seller cancel',
        contactChannel: 'Telegram @tariq',
      });
    const sCancel = await seller.agent
      .patch(`/api/bookings/${b3.body.data.id}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'cancelled' });
    expect(sCancel.body.data.sellerCredibilityScore).toBe(92);

    // 5. Buyer reports accepted booking unfulfilled -> seller -15 (77)
    const b4 = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId,
        preferredDate: 'Thursday 16:00',
        notes: 'Test unfulfilled',
        contactChannel: 'Telegram @tariq',
      });
    await seller.agent
      .patch(`/api/bookings/${b4.body.data.id}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'accepted' });
    const sUnfulfilled = await student.agent
      .patch(`/api/bookings/${b4.body.data.id}/status`)
      .set('x-csrf-token', student.csrfToken)
      .send({ status: 'unfulfilled' });
    expect(sUnfulfilled.body.data.sellerCredibilityScore).toBe(77);

    // 6. Seller marks buyer no-show -> buyer -12 (73)
    const b5 = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId,
        preferredDate: 'Friday 17:00',
        notes: 'Test no-show',
        contactChannel: 'Telegram @tariq',
      });
    await seller.agent
      .patch(`/api/bookings/${b5.body.data.id}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'accepted' });
    const cNoShow = await seller.agent
      .patch(`/api/bookings/${b5.body.data.id}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'no_show' });
    expect(cNoShow.body.data.customerCredibilityScore).toBe(73);

    // 7. Completed order gives +2 to BOTH (seller 79, buyer 75)
    const b6 = await student.agent
      .post('/api/bookings')
      .set('x-csrf-token', student.csrfToken)
      .send({
        listingId,
        preferredDate: 'Saturday 18:00',
        notes: 'Test completion recovery',
        contactChannel: 'Telegram @tariq',
      });
    await seller.agent
      .patch(`/api/bookings/${b6.body.data.id}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'accepted' });
    const completed = await seller.agent
      .patch(`/api/bookings/${b6.body.data.id}/status`)
      .set('x-csrf-token', seller.csrfToken)
      .send({ status: 'completed' });
    expect(completed.body.data.sellerCredibilityScore).toBe(79);
    expect(completed.body.data.customerCredibilityScore).toBe(75);

    // 8. Check credibility events history & tier + profile bio/avatar/6-language update
    const buyerAfter = await student.agent.get('/api/credibility/me');
    expect(buyerAfter.body.data.score).toBe(75);
    expect(buyerAfter.body.data.tier).toBe('good');
    expect(buyerAfter.body.data.events.length).toBeGreaterThanOrEqual(4);

    const profileUpdate = await student.agent
      .patch('/api/auth/profile')
      .set('x-csrf-token', student.csrfToken)
      .send({
        bio: 'RUDN Medical student looking for halal food & tutoring.',
        avatarUrl: '/avatars/campus.svg',
        preferredLanguage: 'fr',
        languagesSpoken: ['English', 'Arabic', 'French'],
      });
    expect(profileUpdate.status).toBe(200);
    expect(profileUpdate.body.data.user.preferredLanguage).toBe('fr');
    expect(profileUpdate.body.data.user.avatarUrl).toBe('/avatars/campus.svg');
    expect(profileUpdate.body.data.user.bio).toContain('RUDN Medical student');
  });

  it('supports up to 4 verified listing photos while blocking SVG/XSS payloads and >4 images', async () => {
    const seller = await loginAs(app, 'seller.beauty@mosa.local', 'MosaSeller!2026');
    const admin = await loginAs(app, 'admin@mosa.local', 'MosaAdmin!2026');

    // Valid minimal 1x1 PNG (starts with 89 50 4E 47 0D 0A 1A 0A, length >= 16 bytes)
    const validPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=';

    const baseListing = {
      marketplace: 'beauty',
      categoryGroup: 'Hair',
      subcategory: 'African braiding',
      title: 'Boho Braids Gallery Studio',
      summary: 'Crisp knotless boho braids with 4 curated lookbook photos near RUDN.',
      description: 'Includes wash, blow-dry, and styling near RUDN Campus Gate 2.',
      priceRub: 3200,
      priceUnit: 'session',
      actionMode: 'book',
      locationHub: 'rudn',
      locationZone: 'RUDN Dorm 6',
      languages: ['English', 'Russian'],
      communities: ['nigerian', 'pan-african'],
      intentions: ['change-hairstyle'],
    };

    // 1. Reject 5 photos (> max 4)
    const tooManyRes = await seller.agent
      .post('/api/seller/listings')
      .set('x-csrf-token', seller.csrfToken)
      .send({
        ...baseListing,
        photos: [validPng, validPng, validPng, validPng, 'https://example.com/extra.jpg'],
      });
    expect(tooManyRes.status).toBe(400);

    // 2. Reject SVG data URI / javascript: XSS / fake PNG magic bytes
    for (const badPhoto of [
      'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+',
      'javascript:alert(1)',
      'data:image/png;base64,PGh0bWw+PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0PjwvaHRtbD4=',
    ]) {
      const badRes = await seller.agent
        .post('/api/seller/listings')
        .set('x-csrf-token', seller.csrfToken)
        .send({ ...baseListing, photos: [badPhoto] });
      expect(badRes.status).toBe(400);
    }

    // 3. Accept up to 4 valid photos (mixed PNG upload + https URL + /showcase path)
    const created = await seller.agent
      .post('/api/seller/listings')
      .set('x-csrf-token', seller.csrfToken)
      .send({
        ...baseListing,
        photos: [
          validPng,
          'https://images.unsplash.com/photo-1560066984-138dadb4c035',
          '/showcase/beauty-braids.svg',
          validPng,
        ],
      });
    expect(created.status).toBe(201);
    expect(created.body.data.photos).toHaveLength(4);
    const createdId = created.body.data.id as string;

    // 4. Approve and verify public listings return the uploaded 4 photos
    const modRes = await admin.agent
      .patch(`/api/admin/listings/${createdId}/moderate`)
      .set('x-csrf-token', admin.csrfToken)
      .send({ status: 'approved', verifySeller: true });
    expect(modRes.status).toBe(200);
    expect(modRes.body.data.photos).toHaveLength(4);
    expect(modRes.body.data.sellerVerified).toBe(true);

    const publicRes = await request(app).get(`/api/listings/${createdId}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.photos).toHaveLength(4);
  });
});
