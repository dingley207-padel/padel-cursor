import { Router } from 'express';
import { body, validationResult, query } from 'express-validator';
import { supabase } from '../lib/supabase';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/chat/:communityId/messages - Get messages
router.get(
  '/:communityId/messages',
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      const { communityId } = req.params;
      const { subCommunityId, limit = '50', offset = '0' } = req.query;

      let query = supabase
        .from('chat_messages')
        .select('*')
        .eq('community_id', communityId)
        .order('created_at', { ascending: false })
        .limit(parseInt(limit as string))
        .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

      if (subCommunityId) {
        query = query.eq('sub_community_id', subCommunityId as string);
      } else {
        query = query.is('sub_community_id', null);
      }

      const { data: messages, error } = await query;

      if (error) {
        return res.status(500).json({ error: 'Failed to fetch messages' });
      }

      res.json({ messages: messages.reverse() }); // Reverse to show oldest first
    } catch (error: any) {
      console.error('Error in GET /chat/:communityId/messages:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/chat/:communityId/messages - Send message
router.post(
  '/:communityId/messages',
  authenticate,
  [
    body('message').trim().notEmpty().withMessage('Message is required'),
    body('sub_community_id').optional().isUUID(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { communityId } = req.params;
      const { message, sub_community_id } = req.body;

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
          sub_community_id: sub_community_id || null,
          sender_id: req.userId!,
          sender_name: user.name,
          message,
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to send message' });
      }

      res.status(201).json({ message: chatMessage });
    } catch (error: any) {
      console.error('Error in POST /chat/:communityId/messages:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;

