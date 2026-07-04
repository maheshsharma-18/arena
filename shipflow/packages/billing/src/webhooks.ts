import crypto from 'node:crypto';
import {getEnv} from '@shipflow/config';

/** Verifies a Razorpay webhook signature (HMAC-SHA256 of the raw body). */
export function verifyRazorpaySignature(rawBody: string, signature: string | null): boolean {
  const env = getEnv();
  if (!signature || !env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = crypto.createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
