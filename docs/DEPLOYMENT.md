# Deployment Guide

## Backend Deployment (Railway)

1. Create a Railway account and project
2. Connect your GitHub repository
3. Set environment variables in Railway dashboard:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_KEY`
   - `JWT_SECRET`
   - `STRIPE_SECRET_KEY`
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_VERIFY_SERVICE_SID`
   - `TWILIO_WHATSAPP_FROM`
   - `TWILIO_CONTENT_SID`
   - `FRONTEND_URL`
4. Railway will auto-deploy on push to main branch

## Mobile App Deployment (EAS Build)

### Prerequisites
- Expo account
- Apple Developer account ($99/year)
- EAS CLI installed: `npm install -g eas-cli`

### Setup

1. Login to EAS:
```bash
cd mobile
eas login
```

2. Configure EAS:
```bash
eas build:configure
```

3. Update `eas.json` with your Apple credentials

4. Build for iOS:
```bash
eas build --platform ios --profile production
```

5. Submit to TestFlight:
```bash
eas submit --platform ios
```

### Environment Variables

Set in `mobile/.env.local`:
```
EXPO_PUBLIC_API_URL=https://your-backend.railway.app
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_xxx
```

## Database Setup (Supabase)

1. Create Supabase project
2. Run SQL schema from `docs/database-schema.sql`
3. Configure Row Level Security policies
4. Get API keys from Supabase dashboard

## GitHub Actions

The workflows are already configured:
- `backend-deploy.yml` - Auto-deploys backend to Railway
- `mobile-build.yml` - Triggers EAS build on mobile changes

Set these secrets in GitHub:
- `RAILWAY_TOKEN` - Railway deployment token
- `EXPO_TOKEN` - Expo access token

