import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { supabase } from '../lib/supabase';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/communities - List all communities
router.get('/', async (req, res) => {
  try {
    const { data: communities, error } = await supabase
      .from('communities')
      .select(`
        *,
        owner:users!communities_owner_id_fkey(id, name, phone),
        _count:community_memberships(count),
        sessions_count:sessions(count)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch communities' });
    }

    res.json({ communities });
  } catch (error: any) {
    console.error('Error in GET /communities:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/communities/:id - Get community details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: community, error } = await supabase
      .from('communities')
      .select(`
        *,
        owner:users!communities_owner_id_fkey(id, name, phone),
        sub_communities(*),
        sessions(*)
      `)
      .eq('id', id)
      .single();

    if (error || !community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    res.json({ community });
  } catch (error: any) {
    console.error('Error in GET /communities/:id:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/communities - Create community (manager only)
router.post(
  '/',
  authenticate,
  authorize('community_manager', 'super_admin'),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('description').optional(),
    body('location').optional(),
    body('membership_fee').optional().isInt({ min: 0 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, location, membership_fee } = req.body;

      const { data: community, error } = await supabase
        .from('communities')
        .insert({
          name,
          description,
          location,
          owner_id: req.userId!,
          membership_fee: membership_fee || 0,
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to create community' });
      }

      // Assign manager role
      await supabase.from('user_roles').insert({
        user_id: req.userId!,
        role_name: 'community_manager',
        community_id: community.id,
      });

      res.status(201).json({ community });
    } catch (error: any) {
      console.error('Error in POST /communities:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// PUT /api/communities/:id - Update community (manager only)
router.put(
  '/:id',
  authenticate,
  authorize('community_manager', 'super_admin'),
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      // Check if user is owner or super admin
      const { data: community } = await supabase
        .from('communities')
        .select('owner_id')
        .eq('id', id)
        .single();

      if (!community) {
        return res.status(404).json({ error: 'Community not found' });
      }

      if (community.owner_id !== req.userId && req.userRole !== 'super_admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const updates: any = {};
      if (req.body.name) updates.name = req.body.name;
      if (req.body.description !== undefined) updates.description = req.body.description;
      if (req.body.location !== undefined) updates.location = req.body.location;
      if (req.body.membership_fee !== undefined) updates.membership_fee = req.body.membership_fee;
      if (req.body.logo !== undefined) updates.logo = req.body.logo;
      if (req.body.instagram_url !== undefined) updates.instagram_url = req.body.instagram_url;
      if (req.body.facebook_url !== undefined) updates.facebook_url = req.body.facebook_url;
      if (req.body.x_url !== undefined) updates.x_url = req.body.x_url;
      if (req.body.website_url !== undefined) updates.website_url = req.body.website_url;

      const { data: updated, error } = await supabase
        .from('communities')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update community' });
      }

      res.json({ community: updated });
    } catch (error: any) {
      console.error('Error in PUT /communities/:id:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// DELETE /api/communities/:id - Delete community (manager only)
router.delete(
  '/:id',
  authenticate,
  authorize('community_manager', 'super_admin'),
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      // Check if user is owner or super admin
      const { data: community } = await supabase
        .from('communities')
        .select('owner_id')
        .eq('id', id)
        .single();

      if (!community) {
        return res.status(404).json({ error: 'Community not found' });
      }

      if (community.owner_id !== req.userId && req.userRole !== 'super_admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await supabase
        .from('communities')
        .delete()
        .eq('id', id);

      if (error) {
        return res.status(500).json({ error: 'Failed to delete community' });
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('Error in DELETE /communities/:id:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/communities/:id/join - Join community (payment required)
router.post(
  '/:id/join',
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      // Check if already a member
      const { data: existing } = await supabase
        .from('community_memberships')
        .select('id')
        .eq('user_id', req.userId!)
        .eq('community_id', id)
        .single();

      if (existing) {
        return res.status(400).json({ error: 'Already a member' });
      }

      // Get community details
      const { data: community } = await supabase
        .from('communities')
        .select('membership_fee')
        .eq('id', id)
        .single();

      if (!community) {
        return res.status(404).json({ error: 'Community not found' });
      }

      // If free, join directly
      if (community.membership_fee === 0) {
        const { error } = await supabase
          .from('community_memberships')
          .insert({
            user_id: req.userId!,
            community_id: id,
          });

        if (error) {
          return res.status(500).json({ error: 'Failed to join community' });
        }

        return res.json({ success: true, message: 'Joined community successfully' });
      }

      // If paid, return payment intent info (Stripe integration will be added)
      res.json({
        success: true,
        requiresPayment: true,
        amount: community.membership_fee,
        communityId: id,
      });
    } catch (error: any) {
      console.error('Error in POST /communities/:id/join:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/communities/:id/leave - Leave community
router.post(
  '/:id/leave',
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      const { error } = await supabase
        .from('community_memberships')
        .delete()
        .eq('user_id', req.userId!)
        .eq('community_id', id);

      if (error) {
        return res.status(500).json({ error: 'Failed to leave community' });
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('Error in POST /communities/:id/leave:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// GET /api/communities/:id/members - List members
router.get('/:id/members', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: members, error } = await supabase
      .from('community_memberships')
      .select(`
        *,
        user:users!community_memberships_user_id_fkey(id, name, email, phone, profile_image)
      `)
      .eq('community_id', id);

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch members' });
    }

    res.json({ members });
  } catch (error: any) {
    console.error('Error in GET /communities/:id/members:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/communities/:id/sessions - List sessions
router.get('/:id/sessions', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: sessions, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('community_id', id)
      .order('date', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch sessions' });
    }

    res.json({ sessions });
  } catch (error: any) {
    console.error('Error in GET /communities/:id/sessions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/communities/:id/sub-communities - List sub-communities
router.get('/:id/sub-communities', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: subCommunities, error } = await supabase
      .from('sub_communities')
      .select('*')
      .eq('community_id', id)
      .order('created_at', { ascending: true });

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch sub-communities' });
    }

    res.json({ subCommunities });
  } catch (error: any) {
    console.error('Error in GET /communities/:id/sub-communities:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

