import {verifyRazorpaySignature} from '@shipflow/billing';
import {db, webhookEvents} from '@shipflow/db';
import {inngest} from '@shipflow/inngest';

/** Razorpay webhook receiver — verify → log → hand off to `syncBillingWebhook` (PRD §9). */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature');

  if (!verifyRazorpaySignature(rawBody, signature)) {
    return new Response('Invalid signature', {status: 401});
  }

  const payload = JSON.parse(rawBody);
  const eventType = payload.event as string;

  await db.insert(webhookEvents).values({source: 'razorpay', eventType, payload});

  await inngest.send({name: 'billing/webhook-received', data: {eventType, payload}});

  return Response.json({received: true});
}
