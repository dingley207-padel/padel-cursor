# Supabase Setup Instructions

## ✅ What's Already Configured

Your Supabase credentials have been added to `backend/.env`:
- **Project URL**: `https://tfwounnnzvgubkwpvcui.supabase.co`
- **Anon Key**: ✅ Added

## ⚠️ What You Still Need

### 1. Service Role Key (Required for Backend)

The service role key is needed for backend operations that bypass Row Level Security.

**To get it:**
1. Go to your Supabase project: https://supabase.com/dashboard/project/tfwounnnzvgubkwpvcui
2. Click **Settings** (gear icon) in the left sidebar
3. Click **API** in the settings menu
4. Scroll down to **Project API keys**
5. Find the **`service_role`** key (⚠️ Keep this secret!)
6. Copy it
7. Replace `YOUR_SERVICE_ROLE_KEY_HERE` in `backend/.env`

### 2. Run Database Schema

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **New query**
3. Copy the entire contents of `docs/database-schema.sql`
4. Paste into the SQL Editor
5. Click **Run** (or press Cmd/Ctrl + Enter)
6. Verify tables are created by checking **Table Editor**

### 3. Generate JWT Secret

Run this command to generate a secure JWT secret:
```bash
openssl rand -base64 32
```

Copy the output and replace `YOUR_JWT_SECRET_HERE` in `backend/.env`

### 4. Optional: Configure Row Level Security (RLS)

For development, you can disable RLS temporarily:
1. Go to **Authentication** > **Policies** in Supabase
2. For each table, you can disable RLS for now
3. In production, configure proper RLS policies

## ✅ Quick Test

After setting up everything, test the connection:

```bash
cd backend
npm install
npm run dev
```

You should see:
```
Server running on port 3000
Environment: development
```

Then test the health endpoint:
```bash
curl http://localhost:3000/health
```

Should return: `{"status":"ok","timestamp":"..."}`

## Next Steps

1. ✅ Get service role key and add to `.env`
2. ✅ Generate JWT secret and add to `.env`
3. ✅ Run database schema in Supabase SQL Editor
4. ✅ Get Stripe test keys (for payments)
5. ✅ Get Twilio credentials (for OTP - optional for now)
6. ✅ Start backend: `cd backend && npm run dev`
7. ✅ Start mobile: `cd mobile && npm start`

## Security Note

⚠️ **Never commit `.env` file to Git!** It's already in `.gitignore`, but double-check it's not tracked:
```bash
git check-ignore backend/.env
```
Should return: `backend/.env`

