# Next.js PWA with Twilio OTP Authentication

A production-grade Progressive Web Application (PWA) built with Next.js 14+, featuring secure phone number authentication using Twilio OTP, PostgreSQL database, and optimized for Vercel deployment.

## 🚀 Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (Vercel Postgres/Neon)
- **ORM**: Prisma
- **Authentication**: NextAuth.js v5 (Auth.js) with Twilio OTP
- **Email**: Resend (optional, for notifications)
- **Styling**: Tailwind CSS
- **Deployment**: Vercel
- **Testing**: Jest, React Testing Library

## ✨ Features

- ✅ Phone number authentication with Twilio OTP
- ✅ Secure JWT session management
- ✅ Protected routes with Next.js middleware
- ✅ Rate limiting on authentication endpoints
- ✅ PWA support with offline capabilities
- ✅ Production-grade security headers
- ✅ Input validation and sanitization
- ✅ Responsive UI with Tailwind CSS
- ✅ TypeScript for type safety
- ✅ Role-based access control foundation

## 📋 Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (Vercel Postgres, Neon, or local)
- Twilio account with Verify API enabled
- (Optional) Resend account for email notifications

## 🛠️ Local Development Setup

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd Ross
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Variables

Copy the example environment file and fill in your values:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your configuration:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/dbname"

# NextAuth.js
NEXTAUTH_SECRET="your-secret-key-here"  # Generate with: openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"

# Twilio
TWILIO_ACCOUNT_SID="your-twilio-account-sid"
TWILIO_AUTH_TOKEN="your-twilio-auth-token"
TWILIO_VERIFY_SERVICE_SID="your-twilio-verify-service-sid"

# Resend (Optional - for email notifications)
RESEND_API_KEY="your-resend-api-key"
RESEND_FROM_EMAIL="noreply@yourdomain.com"

# Rate Limiting (Optional - for production, use Upstash Redis)
UPSTASH_REDIS_REST_URL="your-upstash-redis-url"
UPSTASH_REDIS_REST_TOKEN="your-upstash-redis-token"
```

### 4. Database Setup

Run Prisma migrations to set up your database:

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npm run db:migrate

# (Optional) Seed the database
npm run db:seed
```

### 5. Start Development Server

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
/
├── .github/
│   └── workflows/          # CI/CD pipelines
├── public/
│   ├── icons/              # PWA icons (various sizes)
│   ├── manifest.json       # PWA manifest
│   └── sw.js              # Service worker
├── src/
│   ├── app/               # Next.js App Router pages
│   │   ├── (auth)/        # Auth-related routes (grouped)
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   ├── forgot-password/
│   │   │   └── reset-password/
│   │   ├── (dashboard)/   # Protected routes (grouped)
│   │   ├── api/           # API routes
│   │   │   └── auth/      # Authentication endpoints
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/            # Reusable UI components
│   │   ├── auth/          # Auth-specific components
│   │   └── layout/        # Layout components
│   ├── lib/
│   │   ├── auth/          # Authentication utilities
│   │   ├── db/            # Database client/config
│   │   ├── api/           # API utilities
│   │   ├── twilio/        # Twilio OTP integration
│   │   ├── email/         # Email service
│   │   └── utils/         # Helper functions
│   ├── hooks/             # Custom React hooks
│   ├── types/             # TypeScript type definitions
│   ├── middleware.ts      # Next.js middleware for auth protection
│   └── config/            # App configuration
├── prisma/                # Database schema
│   └── schema.prisma
├── tests/
│   ├── unit/
│   └── integration/
├── .env.local.example     # Environment variables template
├── next.config.js         # Next.js configuration
├── tsconfig.json          # TypeScript configuration
├── package.json
└── vercel.json            # Vercel deployment configuration
```

## 🔐 Authentication Flow

1. **Registration/Signup**:
   - User enters phone number
   - System sends OTP via Twilio
   - User enters OTP code
   - Account is created and user is logged in

2. **Login**:
   - User enters phone number
   - System sends OTP via Twilio
   - User enters OTP code
   - User is authenticated and redirected to dashboard

3. **Password Reset** (via OTP):
   - User requests password reset with phone number
   - System sends OTP
   - User verifies OTP and is logged in

## 🔒 Security Features

- **Security Headers**: Configured in `next.config.js`
  - Strict-Transport-Security
  - X-Frame-Options: DENY
  - X-Content-Type-Options: nosniff
  - Content-Security-Policy
  - Referrer-Policy

- **Rate Limiting**: Implemented on authentication endpoints
- **Input Validation**: Zod schemas for all user inputs
- **Input Sanitization**: XSS protection utilities
- **CSRF Protection**: Built into NextAuth.js
- **JWT Sessions**: Secure httpOnly cookies

## 📱 PWA Features

- Installable on mobile devices
- Offline capabilities with service worker
- App-like experience
- Responsive design

To generate PWA icons, use tools like:
- [PWA Asset Generator](https://github.com/onderceylan/pwa-asset-generator)
- [RealFaviconGenerator](https://realfavicongenerator.net/)

Place generated icons in `public/icons/` directory.

## 🧪 Testing

Run tests with:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch
```

## 📝 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking
- `npm test` - Run tests
- `npm run db:migrate` - Run database migrations
- `npm run db:push` - Push schema changes to database
- `npm run db:seed` - Seed the database
- `npm run db:studio` - Open Prisma Studio

## 🚀 Deployment to Vercel

### 1. Connect to Vercel

1. Push your code to GitHub
2. Import your repository in [Vercel](https://vercel.com)
3. Vercel will automatically detect Next.js

### 2. Configure Environment Variables

In your Vercel project settings, add all environment variables from `.env.local.example`:

- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL` (your production URL)
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_VERIFY_SERVICE_SID`
- `RESEND_API_KEY` (optional)
- `RESEND_FROM_EMAIL` (optional)

### 3. Database Setup

For production, use:
- **Vercel Postgres**: Integrated with Vercel
- **Neon**: Serverless PostgreSQL
- Or any PostgreSQL database

Update `DATABASE_URL` in Vercel environment variables.

### 4. Run Migrations

After deployment, run migrations:

```bash
# Using Vercel CLI
vercel env pull .env.local
npx prisma migrate deploy
```

Or use Prisma Migrate in your CI/CD pipeline.

### 5. Deploy

Vercel will automatically deploy on every push to your main branch. Preview deployments are created for pull requests.

## 🔧 API Endpoints

### Authentication

- `POST /api/auth/send-otp` - Send OTP to phone number
  - Body: `{ phoneNumber: string }`
  
- `POST /api/auth/verify-otp` - Verify OTP code
  - Body: `{ phoneNumber: string, code: string }`

- `POST /api/auth/register` - Register new user
  - Body: `{ phoneNumber: string, code: string, name?: string }`

- `GET/POST /api/auth/[...nextauth]` - NextAuth.js handler

## 🐛 Troubleshooting

### Database Connection Issues

- Verify `DATABASE_URL` is correct
- Check database is accessible from your network
- For Vercel Postgres, ensure connection string includes SSL parameters

### Twilio OTP Not Sending

- Verify Twilio credentials are correct
- Check Twilio Verify Service SID
- Ensure phone number is in E.164 format (+1234567890)
- Check Twilio account has sufficient credits

### Build Errors

- Run `npx prisma generate` before building
- Ensure all environment variables are set
- Check TypeScript errors with `npm run type-check`

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [NextAuth.js Documentation](https://next-auth.js.org)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Twilio Verify API](https://www.twilio.com/docs/verify)
- [Vercel Deployment Guide](https://vercel.com/docs)

## 📄 License

ISC

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 Support

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ using Next.js and Twilio

