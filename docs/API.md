# API Documentation

## Base URL
- Development: `http://localhost:3000`
- Production: `https://your-backend.railway.app`

## Authentication
Most endpoints require authentication via JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

## Endpoints

### Authentication

#### POST /api/auth/register
Create pending registration.

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+971501234567",
  "password": "password123"
}
```

#### POST /api/auth/send-otp
Send WhatsApp OTP.

**Request:**
```json
{
  "phone": "+971501234567"
}
```

#### POST /api/auth/verify-registration
Verify OTP and create user.

**Request:**
```json
{
  "phone": "+971501234567",
  "code": "123456"
}
```

#### POST /api/auth/login
Login with email/phone + password.

**Request:**
```json
{
  "identifier": "john@example.com",
  "password": "password123"
}
```

#### GET /api/auth/me
Get current user (requires auth).

### Communities

#### GET /api/communities
List all communities.

#### GET /api/communities/:id
Get community details.

#### POST /api/communities
Create community (manager only).

#### PUT /api/communities/:id
Update community (manager only).

#### DELETE /api/communities/:id
Delete community (manager only).

#### POST /api/communities/:id/join
Join community (payment required).

#### POST /api/communities/:id/leave
Leave community.

### Sessions

#### GET /api/sessions
List sessions (filters: communityId, status, userId).

#### GET /api/sessions/:id
Get session details.

#### POST /api/sessions
Create session (manager only).

#### PUT /api/sessions/:id
Update session (manager only).

#### DELETE /api/sessions/:id
Cancel session + refund (manager only).

#### POST /api/sessions/:id/book
Book session (payment required).

#### POST /api/sessions/:id/cancel-booking
Cancel booking + refund.

### Chat

#### GET /api/chat/:communityId/messages
Get messages (query: subCommunityId, limit, offset).

#### POST /api/chat/:communityId/messages
Send message.

### Session Templates

#### GET /api/session-templates
List templates (manager only).

#### POST /api/session-templates
Create template (manager only).

#### POST /api/session-templates/:id/publish
Bulk publish sessions from template (manager only).

### Announcements

#### GET /api/announcements
List announcements (query: communityId, subCommunityId).

#### POST /api/announcements
Create announcement (manager only).

### Friendships

#### GET /api/friendships
List friends (query: status).

#### POST /api/friendships
Send friend request.

#### PUT /api/friendships/:id/accept
Accept friend request.

#### PUT /api/friendships/:id/decline
Decline friend request.

#### DELETE /api/friendships/:id
Remove friend.

