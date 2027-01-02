import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { createQuest, findRows } from '../../support/data/quest';
import { emailsTo } from '../../support/fakes/email-server';
import { paidCheckoutEvent, stripeSignature } from '../../support/stripe-event';

test('a paying customer gets one working code by email', async ({ request }) => {
  const quest = await createQuest();
  const email = `buyer-${randomUUID()}@example.test`;
  const payment = paidCheckoutEvent({ quest, email });

  await test.step('before payment the quest is locked', async () => {
    const page = await request.get(`/play/${quest.slug}`);
    expect(page.status()).toBe(200);
    expect(await page.text()).not.toContain(quest.secretText);
  });

  await test.step('the app accepts the payment event', async () => {
    const response = await request.post('/api/stripe/webhook', {
      headers: { 'stripe-signature': stripeSignature(payment.body), 'content-type': 'application/json' },
      data: Buffer.from(payment.body),
    });
    expect(response.status()).toBe(200);
  });

  const purchases = await findRows('purchases', 'quest_id', quest.id);
  const codes = await findRows('unlock_codes', 'quest_id', quest.id);
  const emails = await emailsTo(email);

  await test.step('there is one purchase, one code and one email', () => {
    expect(purchases).toEqual([
      expect.objectContaining({
        source: 'stripe',
        external_ref: payment.sessionId,
        customer_email: email,
        amount_paid_eur: quest.priceEur,
      }),
    ]);
    expect(codes).toEqual([
      expect.objectContaining({ purchase_id: purchases[0].id, max_uses: 15, used_count: 0 }),
    ]);
    expect(emails).toHaveLength(1);
  });

  await test.step('the code from the email opens the quest', async () => {
    // Read the code like the customer does: from the email, not from the database.
    const link = emails[0].text.match(/https?:\/\/\S+\/unlock\?\S+/)?.[0] ?? '';
    const linkParams = new URL(link).searchParams;
    expect(linkParams.get('slug')).toBe(quest.slug);
    expect(linkParams.get('code')).toBe(codes[0].code);

    const unlock = await request.post('/api/unlock', {
      headers: { 'x-real-ip': `test-${randomUUID()}` }, // own request limit for this test
      data: { questSlug: quest.slug, code: linkParams.get('code') },
    });
    expect(await unlock.json()).toEqual({ ok: true, questId: quest.id });

    const page = await request.get(`/play/${quest.slug}`);
    expect(await page.text()).toContain(quest.secretText);
  });
});
