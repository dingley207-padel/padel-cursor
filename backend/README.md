# Backend API Server

Express.js API server for the Sports Community App.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables (see `.env.example`)

3. Set up Supabase database (run `docs/database-schema.sql`)

4. Run development server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create pending registration
- `POST /api/auth/send-otp` - Send WhatsApp OTP
- `POST /api/auth/verify-registration` - Verify OTP and create user
- `POST /api/auth/login` - Login with email/phone + password
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with OTP
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/push-token` - Save push notification token

### Communities
- `GET /api/communities` - List all communities
- `GET /api/communities/:id` - Get community details
- `POST /api/communities` - Create community (manager only)
- `PUT /api/communities/:id` - Update community (manager only)
- `DELETE /api/communities/:id` - Delete community (manager only)
- `POST /api/communities/:id/join` - Join community
- `POST /api/communities/:id/leave` - Leave community
- `GET /api/communities/:id/members` - List members
- `GET /api/communities/:id/sessions` - List sessions
- `GET /api/communities/:id/sub-communities` - List sub-communities

### Sessions
- `GET /api/sessions` - List sessions
- `GET /api/sessions/:id` - Get session details
- `POST /api/sessions` - Create session (manager only)
- `PUT /api/sessions/:id` - Update session (manager only)
- `DELETE /api/sessions/:id` - Cancel session (manager only)
- `POST /api/sessions/:id/book` - Book session
- `POST /api/sessions/:id/cancel-booking` - Cancel booking
- `GET /api/sessions/:id/attendees` - List attendees
- `POST /api/sessions/:id/notify` - Send notification to attendees

### Payments
- `POST /api/payments/create-intent` - Create Stripe payment intent
- `POST /api/payments/confirm` - Confirm payment

### Chat
- `GET /api/chat/:communityId/messages` - Get messages
- `POST /api/chat/:communityId/messages` - Send message

### Session Templates
- `GET /api/session-templates` - List templates
- `POST /api/session-templates` - Create template
- `POST /api/session-templates/:id/publish` - Bulk publish sessions

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run type-check` - Run TypeScript type checking

