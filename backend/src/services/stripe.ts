import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY!;

if (!stripeSecretKey) {
  throw new Error('STRIPE_SECRET_KEY not configured');
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2024-12-18.acacia',
});

export interface CreatePaymentIntentParams {
  amount: number; // in cents
  currency?: string;
  metadata?: Record<string, string>;
  customerId?: string;
}

export const createPaymentIntent = async (
  params: CreatePaymentIntentParams
) => {
  const paymentIntent = await stripe.paymentIntents.create({
    amount: params.amount,
    currency: params.currency || 'aed',
    metadata: params.metadata || {},
    ...(params.customerId && { customer: params.customerId }),
  });

  return paymentIntent;
};

export const refundPayment = async (
  paymentIntentId: string,
  amount?: number
) => {
  const refundParams: Stripe.RefundCreateParams = {
    payment_intent: paymentIntentId,
  };

  if (amount) {
    refundParams.amount = amount;
  }

  const refund = await stripe.refunds.create(refundParams);
  return refund;
};
