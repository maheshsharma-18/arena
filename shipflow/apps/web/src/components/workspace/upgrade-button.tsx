'use client';

import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {trpc} from '@/lib/trpc-client';

/**
 * Creates a Razorpay order via `billing.createCheckout` and hands off to
 * Razorpay Checkout (loaded from their CDN). Wiring is real; it only needs
 * `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` set to actually process a payment.
 */
export function UpgradeButton({planId}: {planId: 'pro' | 'scale'}) {
  const toast = useToast();
  const checkout = trpc.billing.createCheckout.useMutation({
    onSuccess: order => {
      const w = window as unknown as {Razorpay?: new (opts: Record<string, unknown>) => {open: () => void}};
      if (!w.Razorpay) {
        toast({body: 'Razorpay checkout script not loaded. Add RAZORPAY keys and the checkout.js script tag.', type: 'error'});
        return;
      }
      const rzp = new w.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: 'ShipFlow AI',
        description: `Upgrade to ${planId}`,
      });
      rzp.open();
    },
    onError: err => toast({body: err.message, type: 'error'}),
  });

  return (
    <Button
      label={`Upgrade to ${planId === 'pro' ? 'Pro' : 'Scale'}`}
      variant="primary"
      isLoading={checkout.isPending}
      onClick={() => checkout.mutate({planId})}
    />
  );
}
