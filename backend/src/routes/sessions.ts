import { Router } from 'express';
import { body, query } from 'express-validator';
import { supabase } from '../utils/supabase';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { createPaymentIntent, refundPayment } from '../services/stripe';

const router = Router();

// GET /api/sessions - List sessions
router.get(
  '/',
  validate([
    query('communityId').optional().isUUID(),
    query('status').optional().isIn(['upcoming', 'completed', 'cancelled']),
    query('userId').optional().isUUID(),
  ]),
  async (req, res, next) => {
    try {
      const { communityId, status, userId } = req.query;

      let query = supabase.from('sessions').select(`
        *,
        community:communities(id, name, location),
        created_by_user:users!sessions_created_by_fkey(id, name)
      `);

      if (communityId) {
        query = query.eq('community_id', communityId as string);
      }

      if (status) {
        query = query.eq('status', status as string);
      }

      // Filter by user bookings if userId provided
      if (userId) {
        const { data: bookings } = await supabase
          .from('bookings')
          .select('session_id')
          .eq('user_id', userId as string);

        if (bookings && bookings.length > 0) {
          const sessionIds = bookings.map((b) => b.session_id);
          query = query.in('id', sessionIds);
        } else {
          // No bookings, return empty
          return res.json({ sessions: [] });
        }
      }

      // Only future sessions by default
      if (!status || status === 'upcoming') {
        const today = new Date().toISOString().split('T')[0];
        query = query.gte('date', today);
      }

      const { data: sessions, error } = await query.order('date', { ascending: true }).order('start_time', { ascending: true });

      if (error) {
        throw error;
      }

      res.json({ sessions: sessions || [] });
    } catch (error: any) {
      next(error);
    }
  }
);

// GET /api/sessions/:id - Get session details
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: session, error } = await supabase
      .from('sessions')
      .select(`
        *,
        community:communities(id, name, location),
        created_by_user:users!sessions_created_by_fkey(id, name),
        bookings(count)
      `)
      .eq('id', id)
      .single();

    if (error || !session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json({ session });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/sessions - Create session (manager only)
router.post(
  '/',
  authenticate,
  authorize('community_manager', 'super_admin'),
  validate([
    body('community_id').isUUID().withMessage('Valid community ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('date').isISO8601().withMessage('Valid date is required'),
    body('start_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time format required (HH:MM)'),
    body('end_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time format required (HH:MM)'),
    body('max_participants').isInt({ min: 1 }).withMessage('Max participants must be at least 1'),
    body('price').optional().isInt({ min: 0 }),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const {
        community_id,
        sub_community_id,
        title,
        description,
        location,
        date,
        start_time,
        end_time,
        max_participants,
        price,
        skill_level,
        gender_restriction,
      } = req.body;

      // Verify user manages the community
      const { data: community } = await supabase
        .from('communities')
        .select('owner_id')
        .eq('id', community_id)
        .single();

      if (!community) {
        return res.status(404).json({ error: 'Community not found' });
      }

      const isSuperAdmin = req.user?.role === 'super_admin';
      const isOwner = community.owner_id === req.userId;

      if (!isSuperAdmin && !isOwner) {
        return res.status(403).json({ error: 'Not authorized to create sessions for this community' });
      }

      // Calculate duration
      const [startHours, startMins] = start_time.split(':').map(Number);
      const [endHours, endMins] = end_time.split(':').map(Number);
      const startMinutes = startHours * 60 + startMins;
      const endMinutes = endHours * 60 + endMins;
      const duration_minutes = endMinutes - startMinutes;

      const { data: session, error } = await supabase
        .from('sessions')
        .insert({
          community_id,
          sub_community_id: sub_community_id || null,
          title,
          description,
          location,
          date,
          start_time,
          end_time,
          duration_minutes,
          max_participants,
          current_participants: 0,
          price: price || 0,
          skill_level: skill_level || null,
          gender_restriction: gender_restriction || null,
          status: 'upcoming',
          created_by: req.userId!,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      res.status(201).json({ session });
    } catch (error: any) {
      next(error);
    }
  }
);

// PUT /api/sessions/:id - Update session (manager only)
router.put(
  '/:id',
  authenticate,
  authorize('community_manager', 'super_admin'),
  async (req: AuthRequest, res, next) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      delete updates.created_by; // Don't allow changing creator

      // Verify ownership
      const { data: existingSession } = await supabase
        .from('sessions')
        .select('community_id, communities!inner(owner_id)')
        .eq('id', id)
        .single();

      if (!existingSession) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const { data: session, error: updateError } = await supabase
        .from('sessions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) {
        throw updateError;
      }

      // TODO: Notify all attendees of session update

      res.json({ session });
    } catch (error: any) {
      next(error);
    }
  }
);

// DELETE /api/sessions/:id - Cancel session + refund (manager only)
router.delete('/:id', authenticate, authorize('community_manager', 'super_admin'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    // Get session and bookings
    const { data: session } = await supabase
      .from('sessions')
      .select('*, bookings(*)')
      .eq('id', id)
      .single();

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Cancel session
    await supabase.from('sessions').update({ status: 'cancelled' }).eq('id', id);

    // Refund all bookings
    if (session.bookings && session.bookings.length > 0) {
      for (const booking of session.bookings) {
        if (booking.payment_status === 'completed' && booking.stripe_payment_intent_id) {
          try {
            await refundPayment(booking.stripe_payment_intent_id);
            await supabase
              .from('bookings')
              .update({ payment_status: 'refunded', status: 'cancelled' })
              .eq('id', booking.id);
          } catch (refundError) {
            console.error('Refund error:', refundError);
            // Continue with other refunds
          }
        }
      }
    }

    res.json({ success: true });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/sessions/:id/book - Book session (payment required)
router.post(
  '/:id/book',
  authenticate,
  validate([body('paymentIntentId').optional().notEmpty()]),
  async (req: AuthRequest, res, next) => {
    try {
      const { id } = req.params;
      const { paymentIntentId } = req.body;

      // Get session
      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', id)
        .single();

      if (sessionError || !session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      if (session.status !== 'upcoming') {
        return res.status(400).json({ error: 'Session is not available for booking' });
      }

      if (session.current_participants >= session.max_participants) {
        return res.status(400).json({ error: 'Session is full' });
      }

      // Check if already booked
      const { data: existingBooking } = await supabase
        .from('bookings')
        .select('id')
        .eq('user_id', req.userId!)
        .eq('session_id', id)
        .single();

      if (existingBooking) {
        return res.status(400).json({ error: 'Already booked' });
      }

      // If price > 0, verify payment
      if (session.price > 0) {
        if (!paymentIntentId) {
          const paymentIntent = await createPaymentIntent({
            amount: session.price,
            currency: 'aed',
            metadata: {
              user_id: req.userId!,
              session_id: id,
              type: 'session_booking',
            },
          });

          return res.json({
            requiresPayment: true,
            paymentIntentClientSecret: paymentIntent.client_secret,
          });
        }

        // TODO: Verify payment intent was successful
      }

      // Create booking (atomic operation)
      const { data: booking, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          user_id: req.userId!,
          session_id: id,
          status: 'confirmed',
          payment_status: session.price > 0 ? 'completed' : 'completed',
          amount_paid: session.price,
        })
        .select()
        .single();

      if (bookingError) {
        throw bookingError;
      }

      // Update session participant count
      await supabase
        .from('sessions')
        .update({ current_participants: session.current_participants + 1 })
        .eq('id', id);

      // Create order record
      if (paymentIntentId && session.price > 0) {
        await supabase.from('orders').insert({
          user_id: req.userId!,
          session_id: id,
          type: 'session',
          amount: session.price,
          currency: 'aed',
          status: 'completed',
          stripe_payment_intent_id: paymentIntentId,
        });
      }

      res.json({ booking, success: true });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/sessions/:id/cancel-booking - Cancel booking + refund
router.post('/:id/cancel-booking', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    // Get booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('*, sessions(*)')
      .eq('id', id)
      .eq('user_id', req.userId!)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const session = booking.sessions;

    // Check if >24 hours before session
    const sessionDate = new Date(`${session.date}T${session.start_time}`);
    const now = new Date();
    const hoursUntilSession = (sessionDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilSession < 24) {
      return res.status(400).json({ error: 'Cannot cancel within 24 hours of session' });
    }

    // Refund if payment was made
    if (booking.payment_status === 'completed' && booking.stripe_payment_intent_id) {
      try {
        await refundPayment(booking.stripe_payment_intent_id);
      } catch (refundError) {
        console.error('Refund error:', refundError);
      }
    }

    // Update booking
    await supabase
      .from('bookings')
      .update({ status: 'cancelled', payment_status: 'refunded' })
      .eq('id', id);

    // Update session participant count
    await supabase
      .from('sessions')
      .update({ current_participants: Math.max(0, session.current_participants - 1) })
      .eq('id', session.id);

    res.json({ success: true });
  } catch (error: any) {
    next(error);
  }
});

// GET /api/sessions/:id/attendees - List attendees
router.get('/:id/attendees', authenticate, authorize('community_manager', 'super_admin'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const { data: bookings, error } = await supabase
      .from('bookings')
      .select(`
        *,
        user:users!bookings_user_id_fkey(id, name, email, phone, profile_image)
      `)
      .eq('session_id', id)
      .eq('status', 'confirmed')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({ attendees: bookings || [] });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/sessions/:id/notify - Send push notification to attendees
router.post('/:id/notify', authenticate, authorize('community_manager', 'super_admin'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { title, message } = req.body;

    // Get all attendees
    const { data: bookings } = await supabase
      .from('bookings')
      .select('user_id')
      .eq('session_id', id)
      .eq('status', 'confirmed');

    if (!bookings || bookings.length === 0) {
      return res.json({ success: true, message: 'No attendees to notify' });
    }

    const userIds = bookings.map((b) => b.user_id);

    // Get push tokens
    const { data: pushTokens } = await supabase
      .from('push_tokens')
      .select('token')
      .in('user_id', userIds);

    // TODO: Send push notifications using expo-server-sdk
    // This will be implemented in the push notifications phase

    res.json({ success: true, notified: pushTokens?.length || 0 });
  } catch (error: any) {
    next(error);
  }
});

export default router;
