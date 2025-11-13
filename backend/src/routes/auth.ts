import { Router } from 'express';
import { body } from 'express-validator';
import { supabase } from '../utils/supabase';
import { hashPassword, comparePassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { sendWhatsAppOTP, verifyOTP } from '../services/twilio';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

// Generate 6-digit OTP
function generateOTPCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// POST /api/auth/register - Create pending registration
router.post(
  '/register',
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone')
      .matches(/^\+?[1-9]\d{1,14}$/)
      .withMessage('Valid phone number is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
  ]),
  async (req, res, next) => {
    try {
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

      // Create pending registration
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
        throw error;
      }

      res.json({
        success: true,
        message: 'Registration pending. Please verify OTP.',
        pendingRegistrationId: pendingReg.id,
      });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/auth/send-otp - Send WhatsApp OTP
router.post(
  '/send-otp',
  validate([
    body('phone')
      .matches(/^\+?[1-9]\d{1,14}$/)
      .withMessage('Valid phone number is required'),
  ]),
  async (req, res, next) => {
    try {
      const { phone } = req.body;

      // Generate OTP
      const otpCode = generateOTPCode();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes expiry

      // Store OTP in database
      const { error: otpError } = await supabase.from('otp_codes').insert({
        identifier: phone,
        code: otpCode, // In production, hash this
        expires_at: expiresAt.toISOString(),
      });

      if (otpError) {
        throw otpError;
      }

      // Send OTP via WhatsApp
      const result = await sendWhatsAppOTP(phone, otpCode);

      if (!result.success) {
        return res.status(500).json({
          error: result.message || 'Failed to send OTP',
        });
      }

      res.json({
        success: true,
        message: 'OTP sent successfully',
      });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/auth/verify-registration - Verify OTP and create user
router.post(
  '/verify-registration',
  validate([
    body('phone')
      .matches(/^\+?[1-9]\d{1,14}$/)
      .withMessage('Valid phone number is required'),
    body('code').isLength({ min: 6, max: 6 }).withMessage('OTP code is required'),
  ]),
  async (req, res, next) => {
    try {
      const { phone, code } = req.body;

      // Verify OTP
      const { data: otpRecord, error: otpError } = await supabase
        .from('otp_codes')
        .select('*')
        .eq('identifier', phone)
        .eq('code', code)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (otpError || !otpRecord) {
        return res.status(400).json({ error: 'Invalid or expired OTP' });
      }

      // Get pending registration
      const { data: pendingReg, error: regError } = await supabase
        .from('pending_registrations')
        .select('*')
        .eq('phone', phone)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (regError || !pendingReg) {
        return res.status(400).json({ error: 'Registration not found' });
      }

      // Create user
      const { data: user, error: userError } = await supabase
        .from('users')
        .insert({
          email: pendingReg.email,
          phone: pendingReg.phone,
          name: pendingReg.name,
          password_hash: pendingReg.password_hash,
          role: 'member',
          otp_verified: true,
        })
        .select()
        .single();

      if (userError) {
        throw userError;
      }

      // Create default member role
      await supabase.from('user_roles').insert({
        user_id: user.id,
        role_name: 'member',
        community_id: null,
      });

      // Delete pending registration
      await supabase
        .from('pending_registrations')
        .delete()
        .eq('id', pendingReg.id);

      // Generate JWT token
      const token = generateToken({
        userId: user.id,
        email: user.email,
      });

      // Return user without password_hash
      const { password_hash, ...userWithoutPassword } = user;

      res.json({
        token,
        user: userWithoutPassword,
      });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/auth/login - Login with email/phone + password
router.post(
  '/login',
  validate([
    body('identifier')
      .notEmpty()
      .withMessage('Email or phone is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ]),
  async (req, res, next) => {
    try {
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
        email: user.email,
      });

      // Get user roles
      const { data: roles } = await supabase
        .from('user_roles')
        .select('*')
        .eq('user_id', user.id);

      // Return user without password_hash
      const { password_hash, ...userWithoutPassword } = user;

      res.json({
        token,
        user: {
          ...userWithoutPassword,
          roles: roles || [],
        },
      });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/auth/forgot-password - Request password reset
router.post(
  '/forgot-password',
  validate([
    body('identifier')
      .notEmpty()
      .withMessage('Email or phone is required'),
  ]),
  async (req, res, next) => {
    try {
      const { identifier } = req.body;

      // Find user
      const { data: user } = await supabase
        .from('users')
        .select('phone')
        .or(`email.eq.${identifier},phone.eq.${identifier}`)
        .single();

      if (!user) {
        // Don't reveal if user exists
        return res.json({
          success: true,
          message: 'If account exists, OTP has been sent',
        });
      }

      // Generate and send OTP
      const otpCode = generateOTPCode();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10);

      await supabase.from('otp_codes').insert({
        identifier: user.phone,
        code: otpCode,
        expires_at: expiresAt.toISOString(),
      });

      await sendWhatsAppOTP(user.phone, otpCode);

      res.json({
        success: true,
        message: 'If account exists, OTP has been sent',
      });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/auth/reset-password - Reset password with OTP
router.post(
  '/reset-password',
  validate([
    body('phone')
      .matches(/^\+?[1-9]\d{1,14}$/)
      .withMessage('Valid phone number is required'),
    body('code').isLength({ min: 6, max: 6 }).withMessage('OTP code is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
  ]),
  async (req, res, next) => {
    try {
      const { phone, code, password } = req.body;

      // Verify OTP
      const { data: otpRecord } = await supabase
        .from('otp_codes')
        .select('*')
        .eq('identifier', phone)
        .eq('code', code)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!otpRecord) {
        return res.status(400).json({ error: 'Invalid or expired OTP' });
      }

      // Update password
      const passwordHash = await hashPassword(password);
      const { data: user, error } = await supabase
        .from('users')
        .update({ password_hash: passwordHash })
        .eq('phone', phone)
        .select()
        .single();

      if (error || !user) {
        return res.status(400).json({ error: 'Failed to reset password' });
      }

      // Generate new token
      const token = generateToken({
        userId: user.id,
        email: user.email,
      });

      const { password_hash, ...userWithoutPassword } = user;

      res.json({
        token,
        user: userWithoutPassword,
      });
    } catch (error: any) {
      next(error);
    }
  }
);

// GET /api/auth/me - Get current user
router.get('/me', authenticate, async (req: any, res, next) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.userId)
      .single();

    if (error || !user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user roles
    const { data: roles } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', user.id);

    const { password_hash, ...userWithoutPassword } = user;

    res.json({
      user: {
        ...userWithoutPassword,
        roles: roles || [],
      },
    });
  } catch (error: any) {
    next(error);
  }
});

// PUT /api/auth/profile - Update profile
router.put(
  '/profile',
  authenticate,
  validate([
    body('name').optional().trim().notEmpty(),
    body('email').optional().isEmail(),
    body('phone')
      .optional()
      .matches(/^\+?[1-9]\d{1,14}$/),
    body('location').optional(),
    body('skill_level').optional().isIn(['beginner', 'intermediate', 'advanced']),
    body('gender').optional().isIn(['male', 'female', 'prefer_not_to_say']),
  ]),
  async (req: any, res, next) => {
    try {
      const updates = req.body;
      delete updates.password; // Don't allow password update here

      const { data: user, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', req.userId)
        .select()
        .single();

      if (error || !user) {
        throw error || new Error('Failed to update profile');
      }

      const { password_hash, ...userWithoutPassword } = user;

      res.json({ user: userWithoutPassword });
    } catch (error: any) {
      next(error);
    }
  }
);

// POST /api/auth/push-token - Save push notification token
router.post(
  '/push-token',
  authenticate,
  validate([body('token').notEmpty().withMessage('Token is required')]),
  async (req: any, res, next) => {
    try {
      const { token, deviceType } = req.body;

      // Upsert push token
      const { error } = await supabase.from('push_tokens').upsert(
        {
          user_id: req.userId,
          token,
          device_type: deviceType || 'ios',
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'token',
        }
      );

      if (error) {
        throw error;
      }

      res.json({ success: true });
    } catch (error: any) {
      next(error);
    }
  }
);

export default router;
