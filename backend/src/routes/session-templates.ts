import { Router } from 'express';
import { body } from 'express-validator';
import { supabase } from '../utils/supabase';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// GET /api/session-templates - List templates
router.get('/', authenticate, authorize('community_manager', 'super_admin'), async (req: AuthRequest, res, next) => {
  try {
    const { communityId } = req.query;

    let query = supabase.from('session_templates').select('*');

    if (communityId) {
      query = query.eq('community_id', communityId as string);
    }

    const { data: templates, error } = await query.order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({ templates: templates || [] });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/session-templates - Create template
router.post(
  '/',
  authenticate,
  authorize('community_manager', 'super_admin'),
  validate([
    body('community_id').isUUID().withMessage('Valid community ID is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('start_time').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time format required'),
    body('max_participants').isInt({ min: 1 }),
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
          duration_minutes: duration_minutes || 60,
          max_participants,
          price: price || 0,
          skill_level: skill_level || null,
          gender_restriction: gender_restriction || null,
          created_by: req.userId!,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      res.status(201).json({ template });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/session-templates/:id/publish - Bulk publish sessions from template
router.post(
  '/:id/publish',
  authenticate,
  authorize('community_manager', 'super_admin'),
  validate([
    body('startDate').isISO8601().withMessage('Valid start date is required'),
    body('endDate').optional().isISO8601(),
    body('recurrence').optional().isIn(['daily', 'weekly', 'biweekly']),
    body('count').optional().isInt({ min: 1, max: 52 }),
  ]),
  async (req: AuthRequest, res, next) => {
    try {
      const { id } = req.params;
      const { startDate, endDate, recurrence = 'weekly', count = 8 } = req.body;

      // Get template
      const { data: template, error: templateError } = await supabase
        .from('session_templates')
        .select('*')
        .eq('id', id)
        .single();

      if (templateError || !template) {
        return res.status(404).json({ error: 'Template not found' });
      }

      // Calculate dates based on recurrence
      const dates: string[] = [];
      const start = new Date(startDate);
      const end = endDate ? new Date(endDate) : null;

      let currentDate = new Date(start);
      let sessionCount = 0;

      while (sessionCount < count && (!end || currentDate <= end)) {
        dates.push(currentDate.toISOString().split('T')[0]);

        // Calculate next date based on recurrence
        if (recurrence === 'daily') {
          currentDate.setDate(currentDate.getDate() + 1);
        } else if (recurrence === 'weekly') {
          currentDate.setDate(currentDate.getDate() + 7);
        } else if (recurrence === 'biweekly') {
          currentDate.setDate(currentDate.getDate() + 14);
        }

        sessionCount++;
      }

      // Calculate end_time from start_time and duration
      const [startHours, startMins] = template.start_time.split(':').map(Number);
      const startMinutes = startHours * 60 + startMins;
      const endMinutes = startMinutes + template.duration_minutes;
      const endHours = Math.floor(endMinutes / 60);
      const endMins = endMinutes % 60;
      const end_time = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;

      // Create sessions
      const sessionsToInsert = dates.map((date) => ({
        community_id: template.community_id,
        sub_community_id: template.sub_community_id,
        title: template.title,
        description: template.description,
        location: template.location,
        date,
        start_time: template.start_time,
        end_time,
        duration_minutes: template.duration_minutes,
        max_participants: template.max_participants,
        current_participants: 0,
        price: template.price,
        skill_level: template.skill_level,
        gender_restriction: template.gender_restriction,
        status: 'upcoming',
        created_by: req.userId!,
      }));

      const { data: sessions, error: sessionsError } = await supabase
        .from('sessions')
        .insert(sessionsToInsert)
        .select();

      if (sessionsError) {
        throw sessionsError;
      }

      res.json({ sessions: sessions || [], count: sessions?.length || 0 });
    } catch (error: any) {
      next(error);
    }
  }
);

export default router;
