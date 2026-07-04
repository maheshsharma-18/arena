import Razorpay from 'razorpay';
import {getEnv} from '@shipflow/config';

let cached: Razorpay | undefined;

/** Lazily-constructed singleton Razorpay client, only instantiated when a real key is present. */
export function getRazorpay(): Razorpay {
  const env = getEnv();
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new Error('RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured. Add them to .env to enable billing.');
  }
  if (!cached) {
    cached = new Razorpay({key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET});
  }
  return cached;
}
