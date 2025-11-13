import { Router } from 'express';
import { body } from 'express-validator';
import { supabase } from '../utils/supabase';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// GET /api/friendships - List friends
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { status } = req.query;

    let query = supabase
      .from('friendships')
      .select(`
        *,
        friend:users!friendships_friend_id_fkey(id, name, email, profile_image)
      `)
      .eq('user_id', req.userId!)
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status as string);
    }

    const { data: friendships, error } = await query;

    if (error) {
      throw error;
    }

    res.json({ friendships: friendships || [] });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/friendships - Send friend request
router.post(
  '/',
  authenticate,
  validate([body('friend_id').isUUID().withMessage('Valid friend ID is required')]),
  async (req: AuthRequest, res, next) => {
    try {
      const { friend_id } = req.body;

      if (friend_id === req.userId) {
        return res.status(400).json({ error: 'Cannot send friend request to yourself' });
      }

      // Check if friendship already exists
      const { data: existing } = await supabase
        .from('friendships')
        .select('id, status')
        .or(`and(user_id.eq.${req.userId},friend_id.eq.${friend_id}),and(user_id.eq.${friend_id},friend_id.eq.${req.userId})`)
        .single();

      if (existing) {
        if (existing.status === 'accepted') {
          return res.status(400).json({ error: 'Already friends' });
        }
        if (existing.status === 'pending' && existing.user_id === req.userId) {
          return res.status(400).json({ error: 'Friend request already sent' });
        }
      }

      const { data: friendship, error } = await supabase
        .from('friendships')
        .insert({
          user_id: req.userId!,
          friend_id,
          status: 'pending',
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // TODO: Send push notification to friend

      res.status(201).json({ friendship });
    } catch (error: any) {
      next(error);
    }
  }
);

// PUT /api/friendships/:id/accept - Accept request
router.put('/:id/accept', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const { data: friendship, error } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', id)
      .eq('friend_id', req.userId!) // Only accept requests sent TO this user
      .eq('status', 'pending')
      .select()
      .single();

    if (error || !friendship) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    res.json({ friendship });
  } catch (error: any) {
    next(error);
  }
});

// PUT /api/friendships/:id/decline - Decline request
router.put('/:id/decline', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('friendships')
      .delete()
      .eq('id', id)
      .eq('friend_id', req.userId!)
      .eq('status', 'pending');

    if (error) {
      throw error;
    }

    res.json({ success: true });
  } catch (error: any) {
    next(error);
  }
});

// DELETE /api/friendships/:id - Remove friend
router.delete('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('friendships')
      .delete()
      .or(`and(user_id.eq.${req.userId},id.eq.${id}),and(friend_id.eq.${req.userId},id.eq.${id})`);

    if (error) {
      throw error;
    }

    res.json({ success: true });
  } catch (error: any) {
    next(error);
  }
});

export default router;

