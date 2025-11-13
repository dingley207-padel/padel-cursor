# Quick Start Checklist

Follow these steps in order to get the app running:

## ✅ Step 1: Supabase Setup (5 minutes)
- [ ] Go to https://supabase.com and create account
- [ ] Create new project (note the project name)
- [ ] Wait for database to be ready
- [ ] Go to SQL Editor
- [ ] Copy entire contents of `docs/database-schema.sql`
- [ ] Paste and run in SQL Editor
- [ ] Verify tables are created (check Table Editor)

## ✅ Step 2: Get API Keys (10 minutes)

### Supabase Keys
- [ ] Go to Project Settings > API
- [ ] Copy `Project URL` → `SUPABASE_URL`
- [ ] Copy `anon public` key → `SUPABASE_ANON_KEY`
- [ ] Copy `service_role` key → `SUPABASE_SERVICE_KEY` (keep secret!)

### Stripe Keys (Test Mode)
- [ ] Go to https://dashboard.stripe.com/test/apikeys
- [ ] Copy `Secret key` → `STRIPE_SECRET_KEY`
- [ ] Copy `Publishable key` → `STRIPE_PUBLISHABLE_KEY`

### Twilio Keys
- [ ] Go to https://console.twilio.com
- [ ] Copy `Account SID` → `TWILIO_ACCOUNT_SID`
- [ ] Copy `Auth Token` → `TWILIO_AUTH_TOKEN`
- [ ] Get Verify Service SID → `TWILIO_VERIFY_SERVICE_SID`
- [ ] Get WhatsApp number → `TWILIO_WHATSAPP_FROM`

### JWT Secret
- [ ] Generate: `openssl rand -base64 32`
- [ ] Copy result → `JWT_SECRET`

## ✅ Step 3: Configure Backend (2 minutes)
```bash
cd backend
cp .env.example .env
# Edit .env and paste all your keys
```

## ✅ Step 4: Configure Mobile (1 minute)
```bash
cd mobile
# Create .env.local file
echo "EXPO_PUBLIC_API_URL=http://localhost:3000" > .env.local
echo "EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx" >> .env.local
# Replace pk_test_xxx with your actual Stripe publishable key
```

## ✅ Step 5: Install & Run (3 minutes)

### Terminal 1 - Backend
```bash
cd backend
npm install
npm run dev
```
✅ Should see: "Server running on port 3000"

### Terminal 2 - Mobile
```bash
cd mobile
npm install
npm start
```
✅ Press `i` for iOS or `a` for Android

## ✅ Step 6: Test It Works
- [ ] Open app in simulator
- [ ] See welcome screen
- [ ] Try to register (will need Twilio configured for OTP)

## ⚠️ Known Issues to Fix

1. **Mobile screens are placeholders**
   - Communities screen needs API integration
   - Sessions screen needs API integration
   - These are in `mobile/app/(tabs)/`

2. **Twilio WhatsApp setup**
   - Requires WhatsApp Business API approval
   - For testing, you can use SMS instead temporarily

3. **Stripe test mode**
   - Use test card: `4242 4242 4242 4242`
   - Any future expiry date
   - Any CVC

## 🚀 You're Ready!

Once backend is running and mobile app opens, you can:
1. Start implementing the mobile screens
2. Test authentication flow
3. Build out the UI components
4. Test payments with Stripe test cards

## Need Help?

- Check `NEXT_STEPS.md` for detailed guide
- Check `docs/API.md` for API endpoints
- Check `docs/DEPLOYMENT.md` for deployment
