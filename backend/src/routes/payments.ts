import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createPaymentIntent } from '../services/stripe';
import { supabase } from '../lib/supabase';

const router = Router();

// POST /api/payments/create-intent - Create Stripe payment intent
router.post(
  '/create-intent',
  authenticate,
  [
    body('amount').isInt({ min: 1 }).withMessage('Amount is required'),
    body('type').isIn(['session', 'membership']).withMessage('Type must be session or membership'),
    body('session_id').optional().isUUID(),
    body('community_id').optional().isUUID(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { amount, type, session_id, community_id } = req.body;

      const paymentIntent = await createPaymentIntent({
        amount,
        currency: 'aed',
        metadata: {
          user_id: req.userId!,
          session_id,
          community_id,
          type,
        },
      });

      res.json({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      });
    } catch (error: any) {
      console.error('Error creating payment intent:', error);
      res.status(500).json({ error: 'Failed to create payment intent' });
    }
  }
);

// POST /api/payments/confirm - Confirm payment and create booking/order
router.post(
  '/confirm',
  authenticate,
  [
    body('payment_intent_id').notEmpty().withMessage('Payment intent ID is required'),
    body('type').isIn(['session', 'membership']).withMessage('Type must be session or membership'),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { payment_intent_id, type, session_id, community_id } = req.body;

      // Verify payment intent
      const { data: existingOrder } = await supabase
        .from('orders')
        .select('id')
        .eq('stripe_payment_intent_id', payment_intent_id)
        .single();

      if (existingOrder) {
        return res.status(400).json({ error: 'Payment already processed' });
      }

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: req.userId!,
          session_id: session_id || null,
          community_id: community_id || null,
          type,
          amount: req.body.amount,
          currency: 'aed',
          status: 'completed',
          stripe_payment_intent_id: payment_intent_id,
        })
        .select()
        .single();

      if (orderError) {
        return res.status(500).json({ error: 'Failed to create order' });
      }

      // Create booking if session
      if (type === 'session' && session_id) {
        const { data: session } = await supabase
          .from('sessions')
          .select('current_participants, max_participants')
          .eq('id', session_id)
          .single();

        if (session && session.current_participants < session.max_participants) {
          await supabase.from('bookings').insert({
            user_id: req.userId!,
            session_id,
            status: 'confirmed',
            payment_status: 'completed',
            amount_paid: req.body.amount,
          });

          // Update session participant count
          await supabase
            .from('sessions')
            .update({ current_participants: session.current_participants + 1 })
            .eq('id', session_id);
        }
      }

      // Create membership if community
      if (type === 'membership' && community_id) {
        await supabase.from('community_memberships').insert({
          user_id: req.userId!,
          community_id,
        });
      }

      res.json({ success: true, order });
    } catch (error: any) {
      console.error('Error confirming payment:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;

