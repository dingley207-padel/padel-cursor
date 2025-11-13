import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { supabase } from '../lib/supabase';
import { hashPassword, comparePassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { sendOTP, verifyOTP } from '../services/twilio';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/auth/register - Create pending registration
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').matches(/^\+[1-9]\d{1,14}$/).withMessage('Valid phone number is required (E.164 format)'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, email, phone, password } = req.body;

      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .or(`email.eq.${email},phone.eq.${phone}`)
        .single();

      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      // Hash password
      const passwordHash = await hashPassword(password);

      // Store pending registration
      const { data: pendingReg, error } = await supabase
        .from('pending_registrations')
        .insert({
          email,
          phone,
          name,
          password_hash: passwordHash,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating pending registration:', error);
        return res.status(500).json({ error: 'Failed to create registration' });
      }

      res.json({ 
        success: true, 
        message: 'Registration pending. Please verify OTP.',
        pendingRegistrationId: pendingReg.id,
      });
    } catch (error: any) {
      console.error('Error in register:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/auth/send-otp - Send WhatsApp OTP
router.post(
  '/send-otp',
  [
    body('phoneNumber').matches(/^\+[1-9]\d{1,14}$/).withMessage('Valid phone number is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { phoneNumber } = req.body;

      const result = await sendOTP(phoneNumber);

      if (!result.success) {
        return res.status(500).json({ error: result.message || 'Failed to send OTP' });
      }

      res.json({ success: true, message: 'OTP sent successfully' });
    } catch (error: any) {
      console.error('Error in send-otp:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/auth/verify-registration - Verify OTP and create user
router.post(
  '/verify-registration',
  [
    body('phoneNumber').matches(/^\+[1-9]\d{1,14}$/).withMessage('Valid phone number is required'),
    body('code').isLength({ min: 6, max: 6 }).withMessage('OTP code must be 6 digits'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { phoneNumber, code } = req.body;

      // Verify OTP
      const isValid = await verifyOTP(phoneNumber, code);
      if (!isValid) {
        return res.status(400).json({ error: 'Invalid or expired OTP' });
      }

      // Get pending registration
      const { data: pendingReg, error: fetchError } = await supabase
        .from('pending_registrations')
        .select('*')
        .eq('phone', phoneNumber)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (fetchError || !pendingReg) {
        return res.status(400).json({ error: 'Pending registration not found' });
      }

      // Create user
      const { data: user, error: createError } = await supabase
        .from('users')
        .insert({
          email: pendingReg.email,
          phone: pendingReg.phone,
          name: pendingReg.name,
          password_hash: pendingReg.password_hash,
          otp_verified: true,
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creating user:', createError);
        return res.status(500).json({ error: 'Failed to create user' });
      }

      // Delete pending registration
      await supabase
        .from('pending_registrations')
        .delete()
        .eq('id', pendingReg.id);

      // Generate JWT token
      const token = generateToken({
        userId: user.id,
        role: user.role,
      });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
        },
      });
    } catch (error: any) {
      console.error('Error in verify-registration:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/auth/login - Login with email/phone + password
router.post(
  '/login',
  [
    body('identifier').notEmpty().withMessage('Email or phone is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { identifier, password } = req.body;

      // Find user by email or phone
      const { data: user, error } = await supabase
        .from('users')
        .select('*')
        .or(`email.eq.${identifier},phone.eq.${identifier}`)
        .single();

      if (error || !user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Verify password
      const isValid = await comparePassword(password, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate JWT token
      const token = generateToken({
        userId: user.id,
        role: user.role,
      });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
        },
      });
    } catch (error: any) {
      console.error('Error in login:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/auth/forgot-password - Request password reset
router.post(
  '/forgot-password',
  [
    body('identifier').notEmpty().withMessage('Email or phone is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { identifier } = req.body;

      // Find user
      const { data: user } = await supabase
        .from('users')
        .select('phone')
        .or(`email.eq.${identifier},phone.eq.${identifier}`)
        .single();

      if (!user) {
        // Don't reveal if user exists
        return res.json({ success: true, message: 'If user exists, OTP will be sent' });
      }

      // Send OTP
      const result = await sendOTP(user.phone);
      if (!result.success) {
        return res.status(500).json({ error: result.message || 'Failed to send OTP' });
      }

      res.json({ success: true, message: 'OTP sent successfully' });
    } catch (error: any) {
      console.error('Error in forgot-password:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/auth/reset-password - Reset password with OTP
router.post(
  '/reset-password',
  [
    body('identifier').notEmpty().withMessage('Email or phone is required'),
    body('code').isLength({ min: 6, max: 6 }).withMessage('OTP code must be 6 digits'),
    body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { identifier, code, newPassword } = req.body;

      // Find user
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('phone')
        .or(`email.eq.${identifier},phone.eq.${identifier}`)
        .single();

      if (userError || !user) {
        return res.status(400).json({ error: 'User not found' });
      }

      // Verify OTP
      const isValid = await verifyOTP(user.phone, code);
      if (!isValid) {
        return res.status(400).json({ error: 'Invalid or expired OTP' });
      }

      // Update password
      const passwordHash = await hashPassword(newPassword);
      const { error: updateError } = await supabase
        .from('users')
        .update({ password_hash: passwordHash })
        .eq('id', user.id);

      if (updateError) {
        return res.status(500).json({ error: 'Failed to update password' });
      }

      res.json({ success: true, message: 'Password reset successfully' });
    } catch (error: any) {
      console.error('Error in reset-password:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// GET /api/auth/me - Get current user
router.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, name, phone, role, profile_image, location, skill_level, gender, otp_verified, created_at')
      .eq('id', req.userId!)
      .single();

    if (error || !user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user roles
    const { data: roles } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', req.userId!);

    res.json({
      user: {
        ...user,
        roles: roles || [],
      },
    });
  } catch (error: any) {
    console.error('Error in /me:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/auth/profile - Update profile
router.put(
  '/profile',
  authenticate,
  [
    body('name').optional().trim().notEmpty(),
    body('email').optional().isEmail(),
    body('location').optional().trim(),
    body('skill_level').optional().isIn(['beginner', 'intermediate', 'advanced']),
    body('gender').optional().isIn(['male', 'female', 'prefer_not_to_say']),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const updates: any = {};
      if (req.body.name) updates.name = req.body.name;
      if (req.body.email) updates.email = req.body.email;
      if (req.body.location !== undefined) updates.location = req.body.location;
      if (req.body.skill_level) updates.skill_level = req.body.skill_level;
      if (req.body.gender) updates.gender = req.body.gender;

      const { data: user, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', req.userId!)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: 'Failed to update profile' });
      }

      res.json({ user });
    } catch (error: any) {
      console.error('Error in /profile:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/auth/push-token - Save push notification token
router.post(
  '/push-token',
  authenticate,
  [
    body('token').notEmpty().withMessage('Push token is required'),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { token, deviceType } = req.body;

      // Upsert push token
      const { error } = await supabase
        .from('push_tokens')
        .upsert({
          user_id: req.userId!,
          token,
          device_type: deviceType || null,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'token',
        });

      if (error) {
        return res.status(500).json({ error: 'Failed to save push token' });
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('Error in /push-token:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;

