import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { supabase } from '../lib/supabase';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/session-templates - List templates
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { communityId } = req.query;

    let query = supabase
      .from('session_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (communityId) {
      query = query.eq('community_id', communityId as string);
    }

    const { data: templates, error } = await query;

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch templates' });
    }

    res.json({ templates });
  } catch (error: any) {
    console.error('Error in GET /session-templates:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/session-templates - Create template
router.post(
  '/',
  authenticate,
  authorize('community_manager', 'super_admin'),
  [
    body('community_id').notEmpty().withMessage('Community ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('start_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time is required'),
    body('duration_minutes').isInt({ min: 1 }).withMessage('Duration is required'),
    body('max_participants').isInt({ min: 1 }).withMessage('Max participants is required'),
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
        start_time,
        duration_minutes,
        max_participants,
        price,
        skill_level,
        gender_restriction,
      } = req.body;

      const { data: template, error } = await supabase
        .from('session_templates')
        .insert({
          community_id,
          sub_community_id: sub_community_id || null,
          title,
          description,
          location,
          start_time,
          duration_minutes,
          max_participants,
          price: price || 0,
          skill_level: skill_level || null,
          gender_restriction: gender_restriction || null,
          created_by: req.userId!,
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to create template' });
      }

      res.status(201).json({ template });
    } catch (error: any) {
      console.error('Error in POST /session-templates:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/session-templates/:id/publish - Bulk publish sessions from template
router.post(
  '/:id/publish',
  authenticate,
  authorize('community_manager', 'super_admin'),
  [
    body('start_date').isISO8601().withMessage('Start date is required'),
    body('end_date').isISO8601().withMessage('End date is required'),
    body('days_of_week').isArray().withMessage('Days of week is required'),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { start_date, end_date, days_of_week } = req.body;

      // Get template
      const { data: template } = await supabase
        .from('session_templates')
        .select('*')
        .eq('id', id)
        .single();

      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }

      // Generate sessions
      const sessions = [];
      const start = new Date(start_date);
      const end = new Date(end_date);
      const current = new Date(start);

      while (current <= end) {
        const dayOfWeek = current.getDay(); // 0 = Sunday, 1 = Monday, etc.
        if (days_of_week.includes(dayOfWeek)) {
          const startTime = new Date(`${current.toISOString().split('T')[0]}T${template.start_time}`);
          const endTime = new Date(startTime.getTime() + template.duration_minutes * 60000);

          sessions.push({
            community_id: template.community_id,
            sub_community_id: template.sub_community_id,
            title: template.title,
            description: template.description,
            location: template.location,
            date: current.toISOString().split('T')[0],
            start_time: template.start_time,
            end_time: endTime.toTimeString().slice(0, 5),
            duration_minutes: template.duration_minutes,
            max_participants: template.max_participants,
            current_participants: 0,
            price: template.price,
            skill_level: template.skill_level,
            gender_restriction: template.gender_restriction,
            status: 'upcoming',
            created_by: req.userId!,
          });
        }
        current.setDate(current.getDate() + 1);
      }

      if (sessions.length === 0) {
        return res.status(400).json({ error: 'No sessions to create' });
      }

      const { data: createdSessions, error } = await supabase
        .from('sessions')
        .insert(sessions)
        .select();

      if (error) {
        return res.status(500).json({ error: 'Failed to create sessions' });
      }

      res.json({
        success: true,
        count: createdSessions.length,
        sessions: createdSessions,
      });
    } catch (error: any) {
      console.error('Error in POST /session-templates/:id/publish:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;

