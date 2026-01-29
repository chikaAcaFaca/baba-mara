# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Baba Mara** is an AI-powered spiritual advisor platform offering digital fortune telling (coffee cup and tarot readings) through voice-based interactions. The platform targets Turkish, English, and Serbian-speaking markets.

**Current Status**: 87.5% Complete (7 of 8 phases done) - Ready for Phase 8: Polish & Deploy

**Tech Stack:**
- **Framework**: Next.js 15.5.4 with App Router + Turbopack
- **Runtime**: React 19.1.0
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4
- **Database/Auth**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **i18n**: next-intl v3.0 (locales: en, tr, sr)
- **AI Readings**: Anthropic Claude API (with OpenAI fallback)
- **TTS**: OpenAI TTS or ElevenLabs (configurable)
- **Real-time Voice**: LiveKit (client + server SDK v2.0)
- **Payments**: Payten API (REST integration)
- **Mobile**: Capacitor v6 (Android support)
- **Testing**: Jest + Playwright
- **Deployment**: Vercel (auto-deploy from GitHub main branch)

## Development Commands

```bash
# Development with Turbopack
npm run dev

# Production build
npm run build

# Production build with Turbopack
npm run build:turbo

# Start production server
npm start

# Lint codebase
npm run lint

# Unit tests
npm run test
npm run test:watch
npm run test:coverage

# End-to-end tests
npm run test:e2e
npm run test:e2e:ui
npm run test:e2e:debug

# Run all tests
npm run test:all

# Bundle analysis
npm run analyze
```

## Architecture

### Directory Structure

```
/baba-mara
├── app/                           # Next.js App Router
│   ├── [locale]/                  # Internationalized routes
│   │   ├── admin/                 # Admin panel (protected)
│   │   │   ├── page.tsx          # Dashboard with statistics
│   │   │   ├── users/            # User management
│   │   │   ├── transactions/     # Transaction monitoring
│   │   │   └── errors/           # Error log viewer
│   │   ├── auth/                  # Authentication pages
│   │   │   ├── signin/           # Login page
│   │   │   ├── signup/           # Registration page
│   │   │   └── guest/            # Guest mode entry
│   │   ├── dashboard/             # User dashboard
│   │   │   ├── page.tsx          # Main dashboard
│   │   │   ├── history/          # Reading history
│   │   │   ├── transactions/     # User's payment history
│   │   │   └── reading/[id]/     # Reading detail view
│   │   ├── payment/               # Payment flow
│   │   │   ├── page.tsx          # Package selection
│   │   │   ├── success/          # Payment confirmation
│   │   │   └── cancel/           # Payment cancelled
│   │   ├── reading/              # New reading page
│   │   ├── voice/                # Voice call interface
│   │   ├── unauthorized/         # Access denied page
│   │   ├── layout.tsx            # Locale layout with NextIntlProvider
│   │   └── page.tsx              # Homepage
│   ├── api/                       # API routes
│   │   ├── admin/users/          # Admin user operations
│   │   ├── livekit/token/        # LiveKit token generation
│   │   ├── payment/              # Payment create/verify/webhook
│   │   ├── readings/             # Reading create/process/status
│   │   └── log-error/            # Error logging endpoint
│   ├── auth/callback/            # OAuth callback handler
│   ├── globals.css               # Global Tailwind styles
│   ├── layout.tsx                # Root layout
│   └── error.tsx                 # Error boundary
├── components/                    # Shared React components
│   ├── VoiceCall.tsx             # LiveKit voice call component
│   ├── SignOutButton.tsx         # Sign out functionality
│   └── ErrorBoundary.tsx         # Error boundary component
├── hooks/                         # Custom React hooks
│   └── useReadingStatus.ts       # Reading status polling hook
├── lib/                           # Utility libraries
│   ├── ai/                       # AI reading generation
│   │   └── claude.ts             # Claude/OpenAI integration
│   ├── auth/                     # Authentication utilities
│   │   ├── actions.ts            # Auth server actions
│   │   └── admin.ts              # Admin auth helpers
│   ├── errors/                   # Error handling
│   │   ├── errorHandler.ts       # Client error handler
│   │   └── serverErrorLogger.ts  # Server error logger
│   ├── livekit/                  # LiveKit integration
│   │   └── server.ts             # Token generation
│   ├── payten/                   # Payment integration
│   │   └── client.ts             # Payten API client
│   ├── supabase/                 # Database clients
│   │   ├── client.ts             # Browser client
│   │   ├── server.ts             # Server client with cookies
│   │   └── types.ts              # TypeScript types
│   └── tts/                      # Text-to-speech
│       └── index.ts              # OpenAI/ElevenLabs TTS
├── messages/                      # i18n translations
│   ├── en.json                   # English
│   ├── tr.json                   # Turkish
│   └── sr.json                   # Serbian
├── __tests__/                     # Jest unit tests
├── e2e/                           # Playwright E2E tests
├── docs/                          # Documentation
│   ├── context.md                # Development progress tracking
│   ├── DEPLOYMENT_GUIDE.md
│   ├── TESTING_GUIDE.md
│   └── PERFORMANCE.md
├── i18n.ts                        # next-intl configuration
├── middleware.ts                  # Auth + i18n middleware
├── next.config.ts                 # Next.js + bundle analyzer config
├── jest.config.ts                 # Jest configuration
├── playwright.config.ts          # Playwright configuration
└── .env.local                     # Environment variables (not in git)
```

### Multi-language Support

The app uses `next-intl` with three locales defined in `i18n.ts`:
- **en**: English (`mysticcup.baba-mara.com`)
- **tr**: Turkish (`fal.baba-mara.com`)
- **sr**: Serbian (default, `baba-mara.com`)

Translation files are stored in `/messages/{locale}.json`. The middleware handles locale detection and routing.

### Middleware (Route Protection)

The middleware (`middleware.ts`) handles:
1. **i18n routing**: Locale prefix management via `next-intl`
2. **Authentication**: Protects `/dashboard`, `/reading`, `/payment`, `/admin` routes
3. **Admin authorization**: Checks `users.is_admin` for `/admin` routes
4. **Redirects**: Sends unauthenticated users to signin with redirect param

Public routes (no auth required):
- `/`, `/auth/signin`, `/auth/signup`, `/auth/guest`, `/auth/callback`

### Supabase Integration

**Browser Client** (`lib/supabase/client.ts`):
- Uses `createBrowserClient` from `@supabase/ssr`
- For client components and browser-side operations

**Server Client** (`lib/supabase/server.ts`):
- Uses `createServerClient` from `@supabase/ssr`
- For server components, API routes, and server actions
- Handles cookie-based session management

### Database Schema

```sql
-- Users table
users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  locale TEXT DEFAULT 'sr',
  available_credits INTEGER DEFAULT 0,
  total_credits_purchased INTEGER DEFAULT 0,
  is_guest BOOLEAN DEFAULT false,
  is_admin BOOLEAN DEFAULT false,
  subscription_id UUID,
  subscription_status TEXT,
  subscription_renews_at TIMESTAMP,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  last_reading_at TIMESTAMP
)

-- Readings table
readings (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  reading_type TEXT ('coffee' | 'tarot'),
  question TEXT,
  locale TEXT,
  response_text TEXT,
  response_audio_url TEXT,
  status TEXT ('pending' | 'processing' | 'completed' | 'failed'),
  credits_used INTEGER DEFAULT 1,
  was_free_trial BOOLEAN DEFAULT false,
  created_at TIMESTAMP,
  completed_at TIMESTAMP
)

-- Transactions table
transactions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  transaction_type TEXT ('single_reading' | 'top_up' | 'subscription'),
  amount DECIMAL,
  currency TEXT,
  credits_purchased INTEGER,
  status TEXT ('pending' | 'processing' | 'completed' | 'failed' | 'refunded'),
  payten_transaction_id TEXT,
  payten_order_id TEXT,
  created_at TIMESTAMP,
  completed_at TIMESTAMP
)

-- Subscriptions table
subscriptions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  plan_type TEXT DEFAULT 'monthly',
  price_paid DECIMAL,
  status TEXT,
  credits_per_month INTEGER DEFAULT 12,
  credits_remaining INTEGER,
  started_at TIMESTAMP,
  current_period_start TIMESTAMP,
  current_period_end TIMESTAMP
)

-- Error logs table
error_logs (
  id UUID PRIMARY KEY,
  user_id UUID,
  error_type TEXT,
  error_message TEXT,
  error_stack TEXT,
  endpoint TEXT,
  severity TEXT ('low' | 'medium' | 'high' | 'critical'),
  resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMP
)
```

**RPC Functions:**
- `add_user_credits(p_user_id UUID, p_credits INTEGER)` - Add credits to user
- `deduct_user_credits(p_user_id UUID, p_credits INTEGER)` - Deduct credits

### AI Reading Generation

The AI system (`lib/ai/claude.ts`) uses:
1. **Primary**: Anthropic Claude (claude-3-5-sonnet) - requires `ANTHROPIC_API_KEY`
2. **Fallback**: OpenAI GPT-4 - requires `OPENAI_API_KEY`

Features:
- Coffee cup reading (tasseography) prompts
- Tarot card reading prompts
- Multi-language support with cultural context
- Temperature 0.9 for creative/mystical responses

### Text-to-Speech

The TTS system (`lib/tts/index.ts`) supports:
- **OpenAI TTS** (recommended): $0.015/1K chars, uses `tts-1` model
- **ElevenLabs**: Higher quality, more expensive, multilingual v2

Configurable via `TTS_PROVIDER` env variable.

### Payment System

**Pricing:**
- Single Reading: $1.99 (1 credit)
- Monthly Subscription: $9.99 (12 credits/month)
- Credit Top-up: $9.99 (10 credits)

**Flow:**
1. `/api/payment/create` - Initiate Payten payment
2. `/api/payment/verify` - Verify payment status
3. `/api/payment/webhook` - Handle Payten callbacks

### Environment Variables

Required in `.env.local`:
```bash
# Supabase (required)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# AI Reading Generation (at least one required)
ANTHROPIC_API_KEY=sk-ant-your-api-key
OPENAI_API_KEY=sk-your-openai-api-key

# Text-to-Speech
ENABLE_TTS=true
TTS_PROVIDER=openai  # 'openai' or 'elevenlabs'

# ElevenLabs (optional, for TTS)
ELEVENLABS_API_KEY=your-elevenlabs-api-key
ELEVENLABS_VOICE_ID_EN=voice-id
ELEVENLABS_VOICE_ID_TR=voice-id
ELEVENLABS_VOICE_ID_SR=voice-id

# LiveKit (for voice calls)
LIVEKIT_API_KEY=your-livekit-api-key
LIVEKIT_API_SECRET=your-livekit-api-secret
LIVEKIT_URL=wss://your-livekit-server

# Payten Payment (for payments)
PAYTEN_API_KEY=your-payten-api-key
PAYTEN_MERCHANT_ID=your-merchant-id
PAYTEN_ENVIRONMENT=sandbox  # 'sandbox' or 'production'

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Path Aliases

TypeScript is configured with `@/*` pointing to the root directory:
```typescript
import { createClient } from '@/lib/supabase/client'
import type { User } from '@/lib/supabase/types'
```

## Implemented Features

### Authentication & Users
- Email/password authentication
- Google OAuth integration
- Guest mode (anonymous users)
- User profiles with credits system
- Admin role system with middleware protection

### Reading System
- Coffee cup readings (tasseography)
- Tarot card readings
- AI-generated responses (Claude/OpenAI)
- TTS audio generation (OpenAI/ElevenLabs)
- Reading history and detail views

### Voice System (LiveKit)
- Real-time voice calls
- Audio-only mode
- Microphone permission handling
- Token generation API

### Payment System (Payten)
- Single reading purchase
- Monthly subscription
- Credit top-up
- Transaction tracking
- Webhook handling

### Admin Panel
- Dashboard with statistics
- User management (search, filter, add credits, reset password)
- Transaction monitoring
- Error log viewer
- Pagination and filtering

### Internationalization
- 3 languages (English, Turkish, Serbian)
- Locale-prefixed routing
- Localized content and date formatting

## Development Workflow

### Git and Deployment
- **Repository**: GitHub (private)
- **Deployment**: Automatic Vercel deployment on push to main
- **Important**: Always request confirmation from Aleksandar before pushing to main
- Verify build success in Vercel after deployment

### Context Management
The project uses `docs/context.md` for tracking development progress. After 3-5 iterations, update it with:
- Date and current phase
- Completed work
- Code/architecture changes
- TODO sections

### Code Style
- TypeScript strict mode enabled
- ESLint configured (eslint-config-next)
- Use path aliases (`@/lib/...`, `@/components/...`)
- Server components by default, `'use client'` only when needed
- Error handling with try/catch and proper logging

### Testing
- **Unit tests**: Jest with React Testing Library (`__tests__/`)
- **E2E tests**: Playwright (`e2e/`)
- Run `npm run test` before committing
- Run `npm run build` to verify no TypeScript errors

## Legal Requirements

Every language version must display:
> "These readings are generated by an AI-based digital advisor and are intended solely for entertainment and introspective purposes. They are not professional advice."

## Phase 8 TODO (Remaining Work)

1. **Comprehensive Testing** - Unit, integration, and E2E tests
2. **Performance Optimization** - Code splitting, caching, bundle analysis
3. **Error Handling** - Global error boundaries, Sentry integration
4. **Production Deployment** - Vercel config, domain setup, SSL
5. **Monitoring & Analytics** - Google Analytics, performance tracking
6. **Documentation** - API docs, user guides, admin manual
7. **User Feedback** - Beta testing, feedback collection
