# Quick Start Guide - See the App Working

## Option 1: View on Vercel (Already Deployed) 🚀

Your app is already deployed! You can view it at:
- **Production URL**: Check your Vercel dashboard
- Or visit: `https://your-project-name.vercel.app`

### To find your Vercel URL:
1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Find your "Ross" project
3. Click on it to see the deployment URL

---

## Option 2: Run Locally 💻

### Step 1: Check Environment Variables

You need these environment variables. Check if they're set in Vercel:

**Required:**
- `DATABASE_URL` - PostgreSQL connection string
- `NEXTAUTH_SECRET` - Secret key for sessions
- `NEXTAUTH_URL` - Your app URL
- `TWILIO_ACCOUNT_SID` - Twilio account ID
- `TWILIO_AUTH_TOKEN` - Twilio auth token
- `TWILIO_VERIFY_SERVICE_SID` - Twilio Verify service ID

**For Payments (Optional but needed for booking):**
- `STRIPE_SECRET_KEY` - Stripe secret key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key
- `STRIPE_PLATFORM_FEE_PERCENT` - Platform fee (default: 7.5)

### Step 2: Pull Environment Variables from Vercel

```bash
# Install Vercel CLI if you haven't
npm i -g vercel

# Login to Vercel
vercel login

# Link your project
vercel link

# Pull environment variables
vercel env pull .env.local
```

### Step 3: Run Database Migration

```bash
# Make sure DATABASE_URL is set in .env.local
npx prisma migrate dev --name add_padel_features
```

### Step 4: Start Development Server

```bash
npm run dev
```

### Step 5: Open in Browser

Visit: **http://localhost:3000**

---

## Testing the App 🧪

### 1. **Sign Up / Login**
- Go to `/signup` or `/login`
- Enter your phone number
- Enter the OTP code sent via Twilio
- You'll be redirected to the dashboard

### 2. **Create a Community** (Manager Role)
- Go to `/dashboard/communities/new`
- Fill in the form:
  - Name: "Downtown Padel Club"
  - Description: "Weekly padel sessions"
  - Location: "123 Main St"
- Click "Create Community"

### 3. **Create a Session**
- Go to `/dashboard/sessions/new`
- Fill in:
  - Community: Select the community you created
  - Title: "Evening Doubles"
  - Date & Time: Pick a future date/time
  - Price: $25 (or $0 for free)
  - Max Players: 4
- Click "Create Session"

### 4. **Browse Sessions**
- Go to `/dashboard/sessions`
- See all available sessions
- Click on a session to view details

### 5. **Book a Session**
- Click on a session from the list
- Click "Book Session" or "Pay & Book"
- For paid sessions: Enter payment details (use Stripe test card: 4242 4242 4242 4242)
- Booking will be confirmed!

### 6. **View Your Bookings**
- Go to `/dashboard/bookings`
- See all your confirmed bookings

---

## Quick Test Without Full Setup

If you just want to see the UI without database/payments:

1. **Start the dev server** (it will show errors but UI loads):
   ```bash
   npm run dev
   ```

2. **View the pages** (they'll show errors but you can see the design):
   - http://localhost:3000 - Home page
   - http://localhost:3000/login - Login page
   - http://localhost:3000/dashboard - Dashboard (will redirect to login)

---

## Troubleshooting

### "DATABASE_URL is not set"
- Pull env vars from Vercel: `vercel env pull .env.local`
- Or create `.env.local` manually with your database URL

### "Migration failed"
- Make sure your database is accessible
- Check DATABASE_URL is correct
- Try: `npx prisma db push` instead (for development)

### "Stripe not configured"
- Payments won't work, but you can still:
  - Create communities
  - Create sessions
  - Book FREE sessions (price = $0)

### "Can't create community/session"
- You need MANAGER role
- Update your user in the database:
  ```sql
  UPDATE users SET role = 'MANAGER' WHERE "phoneNumber" = 'your-phone-number';
  ```

---

## Need Help?

1. Check the deployment logs in Vercel
2. Check browser console for errors
3. Check terminal for server errors
4. Verify all environment variables are set

---

**The easiest way to see it working: Just visit your Vercel deployment URL!** 🎉

