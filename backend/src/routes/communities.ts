import { Router } from 'express';
import { body } from 'express-validator';
import { supabase } from '../utils/supabase';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { createPaymentIntent } from '../services/stripe';

const router = Router();

// GET /api/communities - List all communities
router.get('/', async (req, res, next) => {
  try {
    const { data: communities, error } = await supabase
      .from('communities')
      .select(`
        *,
        owner:users!communities_owner_id_fkey(id, name, email),
        _count:community_members(count),
        _count:sessions(count)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({ communities: communities || [] });
  } catch (error: any) {
    next(error);
  }
});

// GET /api/communities/:id - Get community details
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: community, error } = await supabase
      .from('communities')
      .select(`
        *,
        owner:users!communities_owner_id_fkey(id, name, email),
        _count:community_members(count),
        _count:sessions(count)
      `)
      .eq('id', id)
      .single();

    if (error || !community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    res.json({ community });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/communities - Create community (manager only)
router.post(
  '/',
  authenticate,
  authorize('community_manager', 'super_admin'),
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('description').optional(),
    body('location').optional(),
    body('membership_fee').optional().isInt({ min: 0 }),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const { name, description, location, membership_fee, logo, instagram_url, facebook_url, x_url, website_url } = req.body;

      const { data: community, error } = await supabase
        .from('communities')
        .insert({
          name,
          description,
          location,
          owner_id: req.userId!,
          membership_fee: membership_fee || 0,
          logo,
          instagram_url,
          facebook_url,
          x_url,
          website_url,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Create Stripe price if membership fee > 0
      if (membership_fee > 0) {
        // TODO: Create Stripe product and price
        // For now, just store the fee
      }

      res.status(201).json({ community });
    } catch (error: any) {
      next(error);
    }
  }
);

// PUT /api/communities/:id - Update community (manager only)
router.put(
  '/:id',
  authenticate,
  authorize('community_manager', 'super_admin'),
  validate([
    body('name').optional().trim().notEmpty(),
    body('description').optional(),
    body('location').optional(),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      delete updates.owner_id; // Don't allow changing owner

      // Verify user owns the community or is super admin
      const { data: community } = await supabase
        .from('communities')
        .select('owner_id')
        .eq('id', id)
        .single();

      if (!community) {
        return res.status(404).json({ error: 'Community not found' });
      }

      const isSuperAdmin = req.user?.role === 'super_admin';
      const isOwner = community.owner_id === req.userId;

      if (!isSuperAdmin && !isOwner) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { data: updatedCommunity, error } = await supabase
        .from('communities')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw error;
      }

      res.json({ community: updatedCommunity });
    } catch (error: any) {
      next(error);
    }
  }
);

// DELETE /api/communities/:id - Delete community (manager only)
router.delete('/:id', authenticate, authorize('community_manager', 'super_admin'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const { data: community } = await supabase
      .from('communities')
      .select('owner_id')
      .eq('id', id)
      .single();

    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    const isSuperAdmin = req.user?.role === 'super_admin';
    const isOwner = community.owner_id === req.userId;

    if (!isSuperAdmin && !isOwner) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { error } = await supabase.from('communities').delete().eq('id', id);

    if (error) {
      throw error;
    }

    res.json({ success: true });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/communities/:id/join - Join community (payment required)
router.post(
  '/:id/join',
  authenticate,
  validate([
    body('paymentIntentId').optional().notEmpty(),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const { id } = req.params;
      const { paymentIntentId } = req.body;

      // Check if community exists
      const { data: community, error: commError } = await supabase
        .from('communities')
        .select('*')
        .eq('id', id)
        .single();

      if (commError || !community) {
        return res.status(404).json({ error: 'Community not found' });
      }

      // Check if already a member
      const { data: existingMembership } = await supabase
        .from('community_memberships')
        .select('id')
        .eq('user_id', req.userId!)
        .eq('community_id', id)
        .single();

      if (existingMembership) {
        return res.status(400).json({ error: 'Already a member' });
      }

      // If membership fee > 0, verify payment
      if (community.membership_fee > 0) {
        if (!paymentIntentId) {
          // Create payment intent
          const paymentIntent = await createPaymentIntent({
            amount: community.membership_fee,
            currency: 'aed',
            metadata: {
              user_id: req.userId!,
              community_id: id,
              type: 'membership',
            },
          });

          return res.json({
            requiresPayment: true,
            paymentIntentClientSecret: paymentIntent.client_secret,
          });
        }

        // TODO: Verify payment intent was successful
      }

      // Create membership
      const { data: membership, error: memError } = await supabase
        .from('community_memberships')
        .insert({
          user_id: req.userId!,
          community_id: id,
        })
        .select()
        .single();

      if (memError) {
        throw memError;
      }

      // Create order record if payment was made
      if (paymentIntentId && community.membership_fee > 0) {
        await supabase.from('orders').insert({
          user_id: req.userId!,
          community_id: id,
          type: 'membership',
          amount: community.membership_fee,
          currency: 'aed',
          status: 'completed',
          stripe_payment_intent_id: paymentIntentId,
        });
      }

      res.json({ membership, success: true });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/communities/:id/leave - Leave community
router.post('/:id/leave', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('community_memberships')
      .delete()
      .eq('user_id', req.userId!)
      .eq('community_id', id);

    if (error) {
      throw error;
    }

    res.json({ success: true });
  } catch (error: any) {
    next(error);
  }
});

// GET /api/communities/:id/members - List members
router.get('/:id/members', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const { data: memberships, error } = await supabase
      .from('community_memberships')
      .select(`
        *,
        user:users!community_memberships_user_id_fkey(id, name, email, phone, profile_image, skill_level)
      `)
      .eq('community_id', id)
      .order('joined_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({ members: memberships || [] });
  } catch (error: any) {
    next(error);
  }
});

// GET /api/communities/:id/sessions - List sessions
router.get('/:id/sessions', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.query;

    let query = supabase
      .from('sessions')
      .select('*')
      .eq('community_id', id);

    if (status) {
      query = query.eq('status', status);
    }

    const { data: sessions, error } = await query.order('date', { ascending: true });

    if (error) {
      throw error;
    }

    res.json({ sessions: sessions || [] });
  } catch (error: any) {
    next(error);
  }
});

// GET /api/communities/:id/sub-communities - List sub-communities
router.get('/:id/sub-communities', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: subCommunities, error } = await supabase
      .from('sub_communities')
      .select('*')
      .eq('community_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({ subCommunities: subCommunities || [] });
  } catch (error: any) {
    next(error);
  }
});

export default router;
