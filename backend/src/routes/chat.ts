import { Router } from 'express';
import { body, query } from 'express-validator';
import { supabase } from '../utils/supabase';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// GET /api/chat/:communityId/messages - Get messages
router.get(
  '/:communityId/messages',
  authenticate,
  validate([
    query('subCommunityId').optional().isUUID(),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 }),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const { communityId } = req.params;
      const { subCommunityId, limit = 50, offset = 0 } = req.query;

      let query = supabase
        .from('chat_messages')
        .select('*')
        .eq('community_id', communityId)
        .order('created_at', { ascending: false })
        .limit(Number(limit))
        .range(Number(offset), Number(offset) + Number(limit) - 1);

      if (subCommunityId) {
        query = query.eq('sub_community_id', subCommunityId as string);
      } else {
        query = query.is('sub_community_id', null);
      }

      const { data: messages, error } = await query;

      if (error) {
        throw error;
      }

      // Reverse to show oldest first (for chat UI)
      res.json({ messages: (messages || []).reverse() });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/chat/:communityId/messages - Send message
router.post(
  '/:communityId/messages',
  authenticate,
  validate([
    body('message').trim().notEmpty().withMessage('Message is required'),
    body('subCommunityId').optional().isUUID(),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const { communityId } = req.params;
      const { message, subCommunityId } = req.body;

      // Get user name
      const { data: user } = await supabase
        .from('users')
        .select('name')
        .eq('id', req.userId!)
        .single();

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const { data: chatMessage, error } = await supabase
        .from('chat_messages')
        .insert({
          community_id: communityId,
          sub_community_id: subCommunityId || null,
          sender_id: req.userId!,
          sender_name: user.name,
          message: message.trim(),
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      res.status(201).json({ message: chatMessage });
    } catch (error: any) {
      next(error);
    }
  }
);

export default router;
