# Next Steps - Getting Started

## 1. Environment Setup

### Backend Environment Variables

Create `backend/.env` file:
```bash
cd backend
cp .env.example .env
```

Fill in the following variables:
```env
# Server
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:8081

# Supabase (get from https://supabase.com/dashboard)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_KEY=your_service_key_here

# JWT (generate with: openssl rand -base64 32)
JWT_SECRET=your_min_32_char_secret_here

# Stripe (get from https://dashboard.stripe.com/apikeys)
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxx

# Twilio (get from https://console.twilio.com)
TWILIO_ACCOUNT_SID=ACxxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_VERIFY_SERVICE_SID=VAxxx
TWILIO_WHATSAPP_FROM=whatsapp:+1234567890
TWILIO_CONTENT_SID=HXxxx

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### Mobile Environment Variables

Create `mobile/.env.local` file:
```env
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
```

## 2. Database Setup

1. **Create Supabase Project**
   - Go to https://supabase.com
   - Create a new project
   - Wait for database to be ready

2. **Run Database Schema**
   - Go to SQL Editor in Supabase dashboard
   - Copy contents from `docs/database-schema.sql`
   - Run the SQL script
   - Verify all tables are created

3. **Configure Row Level Security (RLS)**
   - For now, you can disable RLS for development
   - In production, configure proper RLS policies

## 3. Install Dependencies

### Backend
```bash
cd backend
npm install
```

### Mobile
```bash
cd mobile
npm install
```

## 4. Start Development Servers

### Terminal 1 - Backend
```bash
cd backend
npm run dev
```
Backend will run on http://localhost:3000

### Terminal 2 - Mobile
```bash
cd mobile
npm start
```
Then press `i` for iOS simulator or `a` for Android emulator

## 5. Test the Setup

1. **Test Backend Health**
   ```bash
   curl http://localhost:3000/health
   ```
   Should return: `{"status":"ok","timestamp":"..."}`

2. **Test Mobile App**
   - App should open in simulator
   - Should see welcome screen
   - Try registering a new account

## 6. Complete Mobile Screens (Priority)

The following screens are currently placeholders and need full implementation:

### High Priority
- [ ] `mobile/app/(tabs)/communities/index.tsx` - Communities list with API integration
- [ ] `mobile/app/(tabs)/sessions/index.tsx` - Sessions list with API integration
- [ ] `mobile/app/(tabs)/profile/index.tsx` - Profile screen
- [ ] `mobile/app/(tabs)/manager/index.tsx` - Manager dashboard

### Medium Priority
- [ ] Community detail screen
- [ ] Session detail screen
- [ ] Booking flow with Stripe
- [ ] Chat screen
- [ ] Friends list screen

## 7. Create Reusable UI Components

Create components in `mobile/components/`:
- [ ] `Button.tsx` - Reusable button component
- [ ] `Card.tsx` - Card component for lists
- [ ] `Input.tsx` - Text input component
- [ ] `LoadingSpinner.tsx` - Loading indicator
- [ ] `EmptyState.tsx` - Empty state component

## 8. Testing

### Backend Tests
```bash
cd backend
# Create test files in backend/src/__tests__/
npm test
```

### Mobile Tests
```bash
cd mobile
# Create test files in mobile/__tests__/
npm test
```

## 9. GitHub Secrets Setup

For CI/CD to work, add these secrets in GitHub Settings > Secrets:

1. **RAILWAY_TOKEN**
   - Get from Railway dashboard > Settings > Tokens
   - Create new token and add to GitHub

2. **EXPO_TOKEN**
   - Get from https://expo.dev/accounts/[your-account]/settings/access-tokens
   - Create new token and add to GitHub

## 10. Deployment Preparation

### Railway (Backend)
1. Create Railway account
2. Create new project
3. Connect GitHub repository
4. Select `backend` as root directory
5. Add all environment variables from `backend/.env`
6. Deploy!

### EAS Build (Mobile)
1. Install EAS CLI: `npm install -g eas-cli`
2. Login: `eas login`
3. Configure: `cd mobile && eas build:configure`
4. Update `mobile/eas.json` with your Apple credentials
5. Build: `eas build --platform ios --profile production`

## 11. Immediate Action Items

**To get the app running TODAY:**

1. ✅ Set up Supabase project
2. ✅ Run database schema
3. ✅ Create `backend/.env` with your keys
4. ✅ Create `mobile/.env.local` with API URL
5. ✅ Start backend: `cd backend && npm run dev`
6. ✅ Start mobile: `cd mobile && npm start`
7. ⚠️ Implement communities screen (currently placeholder)
8. ⚠️ Implement sessions screen (currently placeholder)

## 12. Development Workflow

1. **Make changes** to code
2. **Test locally** (backend + mobile)
3. **Commit and push** to GitHub
4. **Backend auto-deploys** to Railway (if on main branch)
5. **Mobile builds** via EAS when ready

## Troubleshooting

### Backend won't start
- Check all environment variables are set
- Verify Supabase connection
- Check port 3000 is not in use

### Mobile won't connect to backend
- Verify `EXPO_PUBLIC_API_URL` is correct
- Check backend is running
- Try using your computer's IP instead of localhost for physical device testing

### Database errors
- Verify schema was run correctly
- Check Supabase project is active
- Verify service key has correct permissions

## Need Help?

- Check `docs/API.md` for API documentation
- Check `docs/DEPLOYMENT.md` for deployment details
- Review `docs/database-schema.sql` for database structure

