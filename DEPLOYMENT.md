# Deployment Guide

## Vercel Deployment

### Prerequisites

1. GitHub repository with your code
2. Vercel account (free tier available)
3. PostgreSQL database (Vercel Postgres, Neon, or any PostgreSQL provider)
4. Twilio account with Verify API enabled

### Step 1: Connect Repository to Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New Project"
3. Import your GitHub repository
4. Vercel will auto-detect Next.js

### Step 2: Configure Environment Variables

In your Vercel project settings, go to "Environment Variables" and add:

#### Required Variables

```
DATABASE_URL=postgresql://user:password@host:port/database
NEXTAUTH_SECRET=your-generated-secret
NEXTAUTH_URL=https://your-domain.vercel.app
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
```

#### Twilio Configuration (Choose One Option)

**Option 1: WhatsApp with Templates (Recommended)**
```
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
TWILIO_CONTENT_SID=HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**Option 2: Twilio Verify API (SMS or WhatsApp)**
```
TWILIO_VERIFY_SERVICE_SID=VAxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**Note:** If both are set, WhatsApp templates will be used. WhatsApp templates allow custom message templates approved by WhatsApp.

#### Optional Variables

```
RESEND_API_KEY=your-resend-api-key
RESEND_FROM_EMAIL=noreply@yourdomain.com
UPSTASH_REDIS_REST_URL=your-upstash-url
UPSTASH_REDIS_REST_TOKEN=your-upstash-token
```

**Important**: 
- Generate `NEXTAUTH_SECRET` using: `openssl rand -base64 32`
- Set `NEXTAUTH_URL` to your production domain after first deployment
- For preview deployments, Vercel automatically sets `NEXTAUTH_URL`

### Step 3: Database Setup

#### Option A: Vercel Postgres (Recommended)

1. In Vercel dashboard, go to "Storage"
2. Create a new Postgres database
3. Copy the connection string to `DATABASE_URL`
4. The connection string already includes SSL parameters

#### Option B: Neon (Serverless PostgreSQL)

1. Create account at [Neon](https://neon.tech)
2. Create a new project
3. Copy the connection string to `DATABASE_URL`
4. Ensure connection string includes `?sslmode=require`

#### Option C: Other PostgreSQL Provider

1. Use your PostgreSQL connection string
2. Ensure it includes SSL parameters for production
3. Format: `postgresql://user:password@host:port/database?sslmode=require`

### Step 4: Run Database Migrations

After setting up the database, run migrations:

#### Using Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Link your project
vercel link

# Pull environment variables
vercel env pull .env.local

# Run migrations
npx prisma migrate deploy
```

#### Using Vercel Build Command

Add to `package.json`:

```json
{
  "scripts": {
    "vercel-build": "prisma generate && prisma migrate deploy && next build"
  }
}
```

Then update `vercel.json`:

```json
{
  "buildCommand": "npm run vercel-build"
}
```

### Step 5: Deploy

1. Push your code to the main branch
2. Vercel will automatically deploy
3. Check deployment logs for any errors
4. Visit your deployment URL

### Step 6: Verify Deployment

1. Test authentication flow:
   - Visit `/signup`
   - Enter phone number
   - Verify OTP
   - Check dashboard access

2. Test protected routes:
   - Try accessing `/dashboard` without login
   - Should redirect to `/login`

3. Check PWA:
   - Open in mobile browser
   - Should show "Add to Home Screen" option

## Environment-Specific Configuration

### Production

- Use production database
- Set `NEXTAUTH_URL` to your production domain
- Enable all security features
- Use production Twilio credentials

### Preview Deployments

- Vercel automatically creates preview deployments for PRs
- `NEXTAUTH_URL` is automatically set
- Can use same database or separate preview database
- Test thoroughly before merging

## Troubleshooting

### Build Failures

1. **Prisma Client not generated**:
   - Add `prisma generate` to build command
   - Or add to `package.json` scripts

2. **Database connection errors**:
   - Verify `DATABASE_URL` is correct
   - Check SSL parameters
   - Verify database is accessible

3. **Environment variable errors**:
   - Check all required variables are set
   - Verify variable names match exactly
   - Check for typos

### Runtime Errors

1. **Authentication not working**:
   - Verify `NEXTAUTH_SECRET` is set
   - Check `NEXTAUTH_URL` matches deployment URL
   - Verify Twilio credentials

2. **OTP not sending**:
   - Check Twilio account has credits
   - Verify phone number format (E.164)
   - Check Twilio Verify Service SID

3. **Database errors**:
   - Run migrations: `npx prisma migrate deploy`
   - Check database connection
   - Verify schema matches Prisma schema

## Post-Deployment Checklist

- [ ] Database migrations completed
- [ ] Environment variables configured
- [ ] Authentication flow tested
- [ ] Protected routes working
- [ ] PWA installable
- [ ] Security headers verified
- [ ] Error monitoring set up (optional)
- [ ] Analytics configured (optional)

## Custom Domain Setup

1. In Vercel dashboard, go to "Domains"
2. Add your custom domain
3. Follow DNS configuration instructions
4. Update `NEXTAUTH_URL` to custom domain
5. Wait for DNS propagation
6. SSL certificate will be automatically provisioned

## Monitoring and Maintenance

### Recommended Tools

- **Vercel Analytics**: Built-in analytics
- **Sentry**: Error tracking
- **LogRocket**: Session replay
- **Upstash Redis**: Rate limiting and caching

### Regular Maintenance

- Keep dependencies updated
- Monitor database performance
- Review security headers
- Check error logs regularly
- Update environment variables as needed

