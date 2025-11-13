# Padel Cursor - Sports Community App

A comprehensive React Native mobile application for managing sports communities (Tennis, Padel, Pickleball, etc.) with session booking, payments, chat, and community management features.

## Project Structure

```
padel-cursor/
├── mobile/                 # React Native Expo app
├── backend/                # Express.js API server
├── .github/                # GitHub Actions workflows
└── docs/                   # Documentation
```

## Tech Stack

### Frontend (React Native + Expo)
- Expo SDK ~54
- TypeScript
- React Navigation (Expo Router)
- Stripe React Native
- Apple Design System

### Backend (Node.js + Express)
- Express.js with TypeScript
- Supabase (PostgreSQL)
- JWT Authentication
- Stripe API
- Twilio (WhatsApp OTP)

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI
- Supabase account
- Twilio account
- Stripe account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/dingley207-padel/padel-cursor.git
cd padel-cursor
```

2. Install dependencies:
```bash
# Backend
cd backend
npm install

# Mobile
cd ../mobile
npm install
```

3. Set up environment variables:
- Copy `backend/.env.example` to `backend/.env` and fill in your values
- Create `mobile/.env.local` with `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`

4. Run the development servers:
```bash
# Backend (from backend/)
npm run dev

# Mobile (from mobile/)
npm start
```

## Development

### Backend
- Development: `npm run dev`
- Build: `npm run build`
- Start: `npm start`

### Mobile
- Start: `npm start`
- iOS: `npm run ios`
- Android: `npm run android`

## Deployment

### Backend
Deployed to Railway with auto-deploy from GitHub.

### Mobile
Build with EAS Build and submit to TestFlight:
```bash
cd mobile
eas build --platform ios --profile production
```

## License

ISC
