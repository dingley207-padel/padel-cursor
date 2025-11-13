import { Router } from 'express';
import { body } from 'express-validator';
import { supabase } from '../utils/supabase';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// GET /api/announcements - List announcements
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { communityId, subCommunityId } = req.query;

    let query = supabase.from('announcements').select('*').order('created_at', { ascending: false });

    if (communityId) {
      query = query.eq('community_id', communityId as string);
    }

    if (subCommunityId) {
      query = query.eq('sub_community_id', subCommunityId as string);
    } else {
      query = query.is('sub_community_id', null);
    }

    const { data: announcements, error } = await query;

    if (error) {
      throw error;
    }

    res.json({ announcements: announcements || [] });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/announcements - Create announcement (manager only)
router.post(
  '/',
  authenticate,
  authorize('community_manager', 'super_admin'),
  validate([
    body('community_id').isUUID().withMessage('Valid community ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const { community_id, sub_community_id, title, message } = req.body;

      const { data: announcement, error } = await supabase
        .from('announcements')
        .insert({
          community_id,
          sub_community_id: sub_community_id || null,
          title,
          message,
          created_by: req.userId!,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // TODO: Send push notifications to all community members

      res.status(201).json({ announcement });
    } catch (error: any) {
      next(error);
    }
  }
);

export default router;

