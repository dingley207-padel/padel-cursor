# Mobile App

React Native mobile application built with Expo.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `app.json`

3. Start development server:
```bash
npm start
```

## Project Structure

```
mobile/
├── app/              # Expo Router screens
│   ├── (auth)/      # Authentication screens
│   └── (tabs)/      # Main app tabs
├── components/      # Reusable UI components
├── contexts/        # React Context providers
├── hooks/           # Custom hooks
├── lib/             # Utilities, API client, types
├── services/        # Business logic services
└── styles/          # Design system
```

## Features

- Phone number authentication with WhatsApp OTP
- PIN and Biometric authentication
- Community browsing and joining
- Session booking
- Stripe payment integration
- Real-time chat
- Push notifications
- Profile management

## Building

### Development Build
```bash
npm start
```

### Production Build (EAS)
```bash
eas build --platform ios --profile production
```

### Submit to TestFlight
```bash
eas submit --platform ios
```

## Scripts

- `npm start` - Start Expo development server
- `npm run ios` - Run on iOS simulator
- `npm run android` - Run on Android emulator
- `npm run web` - Run on web

