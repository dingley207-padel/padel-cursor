import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY!;

if (!stripeSecretKey) {
  throw new Error('STRIPE_SECRET_KEY is not configured');
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2024-12-18.acacia',
});

export interface CreatePaymentIntentParams {
  amount: number; // in cents
  currency?: string;
  metadata: {
    user_id: string;
    session_id?: string;
    community_id?: string;
    type: 'session' | 'membership';
  };
}

export async function createPaymentIntent(params: CreatePaymentIntentParams) {
  const { amount, currency = 'aed', metadata } = params;

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency,
    metadata,
    automatic_payment_methods: {
      enabled: true,
    },
  });

  return paymentIntent;
}

export async function refundPayment(paymentIntentId: string, amount?: number) {
  const refund = await stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: amount, // If not provided, full refund
  });

  return refund;
}

