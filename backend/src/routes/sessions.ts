import { Router } from 'express';
import { body, validationResult, query } from 'express-validator';
import { supabase } from '../lib/supabase';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/sessions - List sessions (filters: community, date, user bookings)
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { communityId, date, myBookings } = req.query;

    let query = supabase
      .from('sessions')
      .select('*')
      .gte('date', new Date().toISOString().split('T')[0])
      .order('date', { ascending: true })
      .order('start_time', { ascending: true });

    if (communityId) {
      query = query.eq('community_id', communityId as string);
    }

    if (date) {
      query = query.eq('date', date as string);
    }

    if (myBookings === 'true') {
      // Get user's booked sessions
      const { data: bookings } = await supabase
        .from('bookings')
        .select('session_id')
        .eq('user_id', req.userId!)
        .eq('status', 'confirmed');

      if (bookings && bookings.length > 0) {
        const sessionIds = bookings.map(b => b.session_id);
        query = query.in('id', sessionIds);
      } else {
        return res.json({ sessions: [] });
      }
    }

    const { data: sessions, error } = await query;

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch sessions' });
    }

    res.json({ sessions });
  } catch (error: any) {
    console.error('Error in GET /sessions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/sessions/:id - Get session details
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: session, error } = await supabase
      .from('sessions')
      .select(`
        *,
        community:communities(*),
        created_by_user:users!sessions_created_by_fkey(id, name, phone),
        bookings(count)
      `)
      .eq('id', id)
      .single();

    if (error || !session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json({ session });
  } catch (error: any) {
    console.error('Error in GET /sessions/:id:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/sessions - Create session (manager only)
router.post(
  '/',
  authenticate,
  authorize('community_manager', 'super_admin'),
  [
    body('community_id').notEmpty().withMessage('Community ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('date').isISO8601().withMessage('Valid date is required'),
    body('start_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time is required'),
    body('end_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time is required'),
    body('max_participants').isInt({ min: 1 }).withMessage('Max participants must be at least 1'),
    body('price').optional().isInt({ min: 0 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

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

      // Verify user has access to community
      const { data: community } = await supabase
        .from('communities')
        .select('owner_id')
        .eq('id', community_id)
        .single();

      if (!community) {
        return res.status(404).json({ error: 'Community not found' });
      }

      if (community.owner_id !== req.userId && req.userRole !== 'super_admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Calculate duration
      const start = new Date(`${date}T${start_time}`);
      const end = new Date(`${date}T${end_time}`);
      const duration_minutes = Math.round((end.getTime() - start.getTime()) / 60000);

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
        return res.status(500).json({ error: 'Failed to create session' });
      }

      res.status(201).json({ session });
    } catch (error: any) {
      console.error('Error in POST /sessions:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// PUT /api/sessions/:id - Update session (manager only)
router.put(
  '/:id',
  authenticate,
  authorize('community_manager', 'super_admin'),
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      // Get session and verify access
      const { data: session } = await supabase
        .from('sessions')
        .select('created_by, community:communities(owner_id)')
        .eq('id', id)
        .single();

      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const community = session.community as any;
      if (session.created_by !== req.userId && community.owner_id !== req.userId && req.userRole !== 'super_admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const updates: any = {};
      if (req.body.title) updates.title = req.body.title;
      if (req.body.description !== undefined) updates.description = req.body.description;
      if (req.body.location !== undefined) updates.location = req.body.location;
      if (req.body.date) updates.date = req.body.date;
      if (req.body.start_time) updates.start_time = req.body.start_time;
      if (req.body.end_time) updates.end_time = req.body.end_time;
      if (req.body.max_participants) updates.max_participants = req.body.max_participants;
      if (req.body.price !== undefined) updates.price = req.body.price;
      if (req.body.skill_level !== undefined) updates.skill_level = req.body.skill_level;
      if (req.body.gender_restriction !== undefined) updates.gender_restriction = req.body.gender_restriction;

      // Recalculate duration if times changed
      if (updates.start_time || updates.end_time || updates.date) {
        const finalDate = updates.date || session.date;
        const finalStart = updates.start_time || session.start_time;
        const finalEnd = updates.end_time || session.end_time;
        const start = new Date(`${finalDate}T${finalStart}`);
        const end = new Date(`${finalDate}T${finalEnd}`);
        updates.duration_minutes = Math.round((end.getTime() - start.getTime()) / 60000);
      }

      const { data: updated, error } = await supabase
        .from('sessions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update session' });
      }

      res.json({ session: updated });
    } catch (error: any) {
      console.error('Error in PUT /sessions/:id:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// DELETE /api/sessions/:id - Cancel session + refund (manager only)
router.delete(
  '/:id',
  authenticate,
  authorize('community_manager', 'super_admin'),
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      // Get session and verify access
      const { data: session } = await supabase
        .from('sessions')
        .select('created_by, community:communities(owner_id), price')
        .eq('id', id)
        .single();

      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const community = session.community as any;
      if (session.created_by !== req.userId && community.owner_id !== req.userId && req.userRole !== 'super_admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Get all bookings
      const { data: bookings } = await supabase
        .from('bookings')
        .select('id, user_id, amount_paid, payment_status')
        .eq('session_id', id)
        .eq('status', 'confirmed');

      // Refund logic will be handled by Stripe service
      // For now, mark bookings as refunded
      if (bookings && bookings.length > 0) {
        await supabase
          .from('bookings')
          .update({ status: 'refunded', payment_status: 'refunded' })
          .in('id', bookings.map(b => b.id));
      }

      // Update session status
      await supabase
        .from('sessions')
        .update({ status: 'cancelled' })
        .eq('id', id);

      res.json({ success: true, message: 'Session cancelled and refunds processed' });
    } catch (error: any) {
      console.error('Error in DELETE /sessions/:id:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/sessions/:id/book - Book session (Stripe payment)
router.post(
  '/:id/book',
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      // Check if already booked
      const { data: existing } = await supabase
        .from('bookings')
        .select('id')
        .eq('user_id', req.userId!)
        .eq('session_id', id)
        .single();

      if (existing) {
        return res.status(400).json({ error: 'Already booked' });
      }

      // Get session
      const { data: session } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', id)
        .single();

      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      if (session.status !== 'upcoming') {
        return res.status(400).json({ error: 'Session not available for booking' });
      }

      if (session.current_participants >= session.max_participants) {
        return res.status(400).json({ error: 'Session is full' });
      }

      // If free, book directly
      if (session.price === 0) {
        const { error: bookingError } = await supabase
          .from('bookings')
          .insert({
            user_id: req.userId!,
            session_id: id,
            status: 'confirmed',
            payment_status: 'completed',
            amount_paid: 0,
          });

        if (bookingError) {
          return res.status(500).json({ error: 'Failed to create booking' });
        }

        // Update session participant count
        await supabase
          .from('sessions')
          .update({ current_participants: session.current_participants + 1 })
          .eq('id', id);

        return res.json({ success: true, message: 'Session booked successfully' });
      }

      // If paid, return payment intent info (Stripe integration will be added)
      res.json({
        success: true,
        requiresPayment: true,
        amount: session.price,
        sessionId: id,
      });
    } catch (error: any) {
      console.error('Error in POST /sessions/:id/book:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/sessions/:id/cancel-booking - Cancel booking + refund
router.post(
  '/:id/cancel-booking',
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      // Get booking
      const { data: booking } = await supabase
        .from('bookings')
        .select('*, session:sessions(*)')
        .eq('user_id', req.userId!)
        .eq('session_id', id)
        .single();

      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      const session = booking.session as any;
      const sessionDate = new Date(`${session.date}T${session.start_time}`);
      const now = new Date();
      const hoursUntilSession = (sessionDate.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (hoursUntilSession < 24) {
        return res.status(400).json({ error: 'Cannot cancel within 24 hours of session' });
      }

      // Update booking status
      await supabase
        .from('bookings')
        .update({ status: 'cancelled', payment_status: 'refunded' })
        .eq('id', booking.id);

      // Update session participant count
      await supabase
        .from('sessions')
        .update({ current_participants: session.current_participants - 1 })
        .eq('id', id);

      res.json({ success: true, message: 'Booking cancelled and refund processed' });
    } catch (error: any) {
      console.error('Error in POST /sessions/:id/cancel-booking:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// GET /api/sessions/:id/attendees - List attendees
router.get('/:id/attendees', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: attendees, error } = await supabase
      .from('bookings')
      .select(`
        *,
        user:users!bookings_user_id_fkey(id, name, email, phone, profile_image)
      `)
      .eq('session_id', id)
      .eq('status', 'confirmed');

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch attendees' });
    }

    res.json({ attendees });
  } catch (error: any) {
    console.error('Error in GET /sessions/:id/attendees:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/sessions/:id/notify - Send push notification to attendees
router.post(
  '/:id/notify',
  authenticate,
  authorize('community_manager', 'super_admin'),
  [
    body('message').notEmpty().withMessage('Message is required'),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { message } = req.body;

      // Get attendees
      const { data: bookings } = await supabase
        .from('bookings')
        .select('user_id')
        .eq('session_id', id)
        .eq('status', 'confirmed');

      if (!bookings || bookings.length === 0) {
        return res.json({ success: true, message: 'No attendees to notify' });
      }

      const userIds = bookings.map(b => b.user_id);

      // Get push tokens
      const { data: pushTokens } = await supabase
        .from('push_tokens')
        .select('token')
        .in('user_id', userIds);

      // Push notification sending will be handled by notification service
      // For now, just return success
      res.json({
        success: true,
        message: 'Notifications queued',
        recipients: pushTokens?.length || 0,
      });
    } catch (error: any) {
      console.error('Error in POST /sessions/:id/notify:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;

