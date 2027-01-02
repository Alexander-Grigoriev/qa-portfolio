import { createHmac, randomUUID } from 'node:crypto';
import type { TestQuest } from './data/quest';

type Payment = { quest: TestQuest; email: string };

/** A "customer has paid" event, like the one Stripe sends after checkout. */
export function paidCheckoutEvent({ quest, email }: Payment) {
  const sessionId = `cs_test_${randomUUID()}`;
  return {
    sessionId,
    body: JSON.stringify({
      id: `evt_${randomUUID()}`,
      object: 'event',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: sessionId,
          object: 'checkout.session',
          payment_status: 'paid',
          amount_total: Math.round(quest.priceEur * 100),
          currency: 'eur',
          customer_details: { email },
          metadata: { quest_id: quest.id, quest_slug: quest.slug, locale: 'en' },
        },
      },
    }),
  };
}

/** Signs the exact text of an event the way Stripe does, with a local test secret. */
export function stripeSignature(body: string): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error('Set STRIPE_WEBHOOK_SECRET to the secret the LOCAL app was started with.');

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  return `t=${timestamp},v1=${signature}`;
}
