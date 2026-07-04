import {inngest} from '../client';
import {db, organizations, subscriptions, invoices} from '@shipflow/db';
import {eq} from 'drizzle-orm';
import {PLANS, type PlanId} from '@shipflow/config';

interface RazorpayPayloadEntity {
  id: string;
  customer_id?: string;
  notes?: {organizationId?: string; planId?: string};
  amount?: number;
  currency?: string;
  status?: string;
}

/** Applies a verified Razorpay webhook payload to our subscriptions/invoices/org plan tables. */
export const syncBillingWebhook = inngest.createFunction(
  {id: 'sync-billing-webhook', retries: 3},
  {event: 'billing/webhook-received'},
  async ({event, step}) => {
    const {eventType, payload} = event.data as {eventType: string; payload: {payload: {payment?: {entity: RazorpayPayloadEntity}; subscription?: {entity: RazorpayPayloadEntity}; order?: {entity: RazorpayPayloadEntity}}}};

    if (eventType === 'order.paid' || eventType === 'payment.captured') {
      const entity = payload.payload.payment?.entity ?? payload.payload.order?.entity;
      const organizationId = entity?.notes?.organizationId;
      const planId = entity?.notes?.planId as PlanId | undefined;
      if (!organizationId || !planId || !PLANS[planId]) {
        return {skipped: true, reason: 'missing org/plan notes on payment'};
      }

      await step.run('upgrade-plan', async () => {
        const plan = PLANS[planId];
        await db
          .update(organizations)
          .set({
            plan: planId,
            repoLimit: plan.repoLimit ?? 999999,
            aiReviewCreditsRemaining: plan.aiReviewCreditsPerMonth ?? 999999,
            updatedAt: new Date(),
          })
          .where(eq(organizations.id, organizationId));
      });

      await step.run('record-invoice', async () => {
        const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.organizationId, organizationId));
        if (sub && entity) {
          await db.insert(invoices).values({
            subscriptionId: sub.id,
            razorpayInvoiceId: entity.id,
            amount: entity.amount ?? 0,
            currency: entity.currency ?? 'INR',
            status: 'paid',
          });
        }
      });
    }

    if (eventType === 'subscription.cancelled') {
      const entity = payload.payload.subscription?.entity;
      if (entity?.notes?.organizationId) {
        await step.run('downgrade-to-free', async () => {
          await db
            .update(organizations)
            .set({plan: 'free', repoLimit: PLANS.free.repoLimit!, updatedAt: new Date()})
            .where(eq(organizations.id, entity.notes!.organizationId!));
        });
      }
    }

    return {processed: true};
  },
);
