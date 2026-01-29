# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Baba Mara** is an AI-powered spiritual advisor platform offering digital fortune telling (coffee cup and tarot readings) through voice-based interactions. The platform targets Turkish, English, and Serbian-speaking markets. All 8 development phases are complete and the platform is production-ready.

**Tech Stack:**
- **Framework**: Next.js 15.5.4 with App Router (Turbopack)
- **Runtime**: React 19.1.0
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4
- **Database/Auth**: Supabase (`@supabase/supabase-js` v2.45.0, `@supabase/ssr` v0.5.0)
- **i18n**: next-intl v3.0 (locales: en, tr, sr)
- **Real-time Voice**: LiveKit (client v2.15.8, server SDK v2.14.0)
- **AI**: Claude 3.5 Sonnet (Anthropic SDK v0.65.0) with OpenAI fallback
- **TTS**: OpenAI TTS (default) or ElevenLabs (premium)
- **Payments**: Payten REST API
- **Mobile**: Capacitor v6 (Android support)
- **Testing**: Jest + Playwright
- **Deployment**: Vercel (auto-deploy from GitHub main branch)

## Development Commands

```bash
# Development
npm run dev                # Start with Turbopack (hot reload)

# Build
npm run build              # Production build with Turbopack
npm start                  # Start production server

# Testing
npm run test               # Run Jest unit tests
npm run test:watch         # Jest watch mode
npm run test:coverage      # Jest with coverage report
npm run test:e2e           # Run Playwright E2E tests
npm run test:e2e:ui        # Playwright with UI
npm run test:e2e:debug     # Playwright debug mode

# Quality
npm run lint               # ESLint
npm run analyze            # Bundle size analysis
```

## Architecture

### Directory Structure

```
/baba-mara
├── app/                          # Next.js App Router
│   ├── layout.tsx               # Root layout (minimal wrapper)
│   ├── error.tsx                # Global error boundary
│   ├── [locale]/                # Locale-based routing (en, tr, sr)
│   │   ├── layout.tsx           # Locale layout with i18n provider
│   │   ├── page.tsx             # Homepage
│   │   ├── not-found.tsx        # 404 page
│   │   ├── loading.tsx          # Loading state
│   │   ├── unauthorized/        # Access denied page
│   │   ├── auth/                # Authentication
│   │   │   ├── signin/          # Sign in page
│   │   │   ├── signup/          # Sign up page
│   │   │   └── guest/           # Guest mode entry
│   │   ├── dashboard/           # User dashboard
│   │   │   ├── page.tsx         # Dashboard overview
│   │   │   ├── history/         # Reading history
│   │   │   ├── transactions/    # Payment history
│   │   │   └── reading/[id]/    # Reading detail view
│   │   ├── payment/             # Payment flow
│   │   │   ├── page.tsx         # Payment selection
│   │   │   ├── plans.tsx        # Pricing plans component
│   │   │   ├── success/         # Payment success
│   │   │   └── cancel/          # Payment cancelled
│   │   ├── reading/             # Text-based reading
│   │   ├── voice/               # Voice reading (LiveKit)
│   │   │   ├── page.tsx         # Voice page (server)
│   │   │   └── client.tsx       # Voice client component
│   │   └── admin/               # Admin panel (protected)
│   │       ├── page.tsx         # Admin dashboard
│   │       ├── users/           # User management
│   │       ├── transactions/    # Transaction overview
│   │       └── errors/          # Error monitoring
│   └── api/                     # API routes
│       ├── auth/callback/       # OAuth callback (Google)
│       ├── readings/
│       │   ├── create/          # Create reading + deduct credit
│       │   ├── process/[id]/    # AI generation (background)
│       │   └── status/[id]/     # Poll reading status
│       ├── payment/
│       │   ├── create/          # Create Payten session
│       │   ├── webhook/         # Payten webhook handler
│       │   └── verify/          # Verify payment status
│       ├── livekit/
│       │   └── token/           # Generate LiveKit JWT token
│       ├── admin/
│       │   └── users/
│       │       ├── reset-password/
│       │       └── add-credits/
│       └── log-error/           # Client error logging
│
├── lib/                         # Business logic & integrations
│   ├── supabase/
│   │   ├── client.ts           # Browser client (createBrowserClient)
│   │   ├── server.ts           # Server client with cookie handling
│   │   └── types.ts            # TypeScript types (User, Reading, etc.)
│   ├── auth/
│   │   ├── actions.ts          # Auth server actions
│   │   └── admin.ts            # Admin utilities
│   ├── ai/
│   │   ├── claude.ts           # Claude API + OpenAI fallback
│   │   └── README.md           # AI documentation
│   ├── livekit/
│   │   ├── server.ts           # Token generation
│   │   └── README.md           # LiveKit documentation
│   ├── payten/
│   │   ├── client.ts           # Payment gateway client
│   │   └── README.md           # Payment documentation
│   ├── tts/
│   │   └── index.ts            # Text-to-speech (OpenAI/ElevenLabs)
│   └── errors/
│       ├── errorHandler.ts     # Error utilities
│       └── serverErrorLogger.ts # Server-side logging
│
├── components/                  # Reusable React components
│   ├── VoiceCall.tsx           # LiveKit voice call UI
│   ├── SignOutButton.tsx       # Sign out button
│   └── ErrorBoundary.tsx       # Error boundary wrapper
│
├── hooks/                       # Custom React hooks
│   └── useReadingStatus.ts     # Poll reading status
│
├── supabase/                    # Database
│   ├── migrations/
│   │   ├── 20250109_initial_schema.sql
│   │   └── 20250109_voice_support.sql
│   └── README.md               # Database setup guide
│
├── messages/                    # i18n translations
│   ├── en.json                 # English
│   ├── tr.json                 # Turkish
│   └── sr.json                 # Serbian
│
├── __tests__/                   # Jest unit tests
├── e2e/                        # Playwright E2E tests
│   ├── auth/
│   └── dashboard/
│
├── docs/                        # Documentation
│   ├── context.md              # Development progress
│   ├── PHASE_*_SUMMARY.md      # Phase completion summaries
│   ├── TESTING_GUIDE.md        # Testing documentation
│   ├── PERFORMANCE.md          # Performance guide
│   └── DEPLOYMENT_GUIDE.md     # Vercel deployment
│
└── public/                      # Static assets
```

### Multi-language Support

The app uses `next-intl` with three locales defined in `i18n.ts`:
- **en**: English (`mysticcup.baba-mara.com` → `babamara.com/en`)
- **tr**: Turkish (`fal.baba-mara.com` → `babamara.com/tr`)
- **sr**: Serbian (`baba-mara.com/sr`) - default locale

Translation files are stored in `/messages/{locale}.json`. The i18n config validates locales and throws 404 if invalid.

### Path Aliases

TypeScript is configured with `@/*` pointing to the root directory:
```typescript
import { createClient } from '@/lib/supabase/client'
import { User, Reading } from '@/lib/supabase/types'
```

## Database Schema (Supabase)

### Tables

**`users`** (extends auth.users)
- Credit system: `available_credits`, `total_credits_purchased`
- User types: `is_guest`, `is_admin`
- Subscription: `subscription_id`, `subscription_status`, `subscription_renews_at`
- Locale preference: `locale` (en, tr, sr)

**`subscriptions`**
- Plan: `plan_type` ('monthly'), `price_paid`, `currency`
- Credits: `credits_per_month` (12), `credits_remaining`
- Status: active, cancelled, expired, paused

**`readings`**
- Types: `reading_type` ('coffee', 'tarot')
- Content: `question`, `response_text`, `response_audio_url`
- Voice: `is_voice_session`, `livekit_room_name`, `livekit_session_duration`
- Status: pending, processing, completed, failed

**`transactions`**
- Types: single_reading, top_up, subscription
- Payten: `payten_transaction_id`, `payten_order_id`, `payten_status`
- Status: pending, processing, completed, failed, refunded

**`error_logs`** (Admin monitoring)
- `error_type`, `error_message`, `error_stack`
- `severity` (low, medium, high, critical)
- `resolved`, `resolved_at`, `resolved_by`

### Database Functions

```sql
deduct_user_credits(p_user_id, p_credits)  -- Returns false if insufficient
add_user_credits(p_user_id, p_credits)     -- Add credits to user
reset_subscription_credits()               -- Monthly reset for subscriptions
```

Row Level Security (RLS) is enabled on all tables.

## Key Integrations

### Supabase (`lib/supabase/`)

**Browser Client** (`client.ts`):
- Uses `createBrowserClient` from `@supabase/ssr`
- For client components and browser-side operations

**Server Client** (`server.ts`):
- Uses `createServerClient` from `@supabase/ssr`
- For server components, API routes, and server actions
- Handles cookie-based session management

### AI Reading Engine (`lib/ai/claude.ts`)

**Primary**: Anthropic Claude 3.5 Sonnet (~$0.02/reading)
**Fallback**: OpenAI GPT-4 Turbo (~$0.03/reading)

- Coffee cup (tasseography) and tarot reading interpretations
- Multi-language support (en, tr, sr)
- Mystical, atmospheric responses (200-400 words)
- Temperature: 0.9 for creativity

### Text-to-Speech (`lib/tts/index.ts`)

**OpenAI TTS** (default): ~$0.003-0.006/reading
**ElevenLabs** (premium): ~$0.06-0.12/reading

- Multi-language voices
- Supabase storage integration

### LiveKit Voice (`lib/livekit/server.ts`)

- Real-time audio communication
- JWT token generation
- Call duration tracking
- Pricing: $0.01/participant minute

### Payten Payments (`lib/payten/client.ts`)

**Pricing:**
- Single reading: $1.99 (1 credit)
- Monthly subscription: $9.99 (12 credits)
- Top-up: $9.99 (10 credits)

**Features:**
- HMAC-SHA256 webhook verification
- Refund processing
- PCI compliance (Payten handles cards)

## Environment Variables

Required in `.env.local`:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# AI & TTS
ANTHROPIC_API_KEY=sk-ant-xxx
OPENAI_API_KEY=sk-xxx
ENABLE_TTS=true
TTS_PROVIDER=openai

# Optional: ElevenLabs (premium TTS)
ELEVENLABS_API_KEY=xxx
ELEVENLABS_VOICE_ID_EN=xxx
ELEVENLABS_VOICE_ID_TR=xxx
ELEVENLABS_VOICE_ID_SR=xxx

# Payment
PAYTEN_API_KEY=xxx
PAYTEN_MERCHANT_ID=xxx
PAYTEN_ENVIRONMENT=sandbox  # or production

# LiveKit Voice
LIVEKIT_API_KEY=xxx
LIVEKIT_API_SECRET=xxx
LIVEKIT_URL=wss://xxx.livekit.cloud

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

See `.env.example` for template.

## Testing

### Jest Unit Tests

```bash
npm run test               # Run all tests
npm run test:watch         # Watch mode
npm run test:coverage      # With coverage report
```

- Location: `__tests__/`
- Coverage thresholds: 70-80%
- Environment: jsdom

### Playwright E2E Tests

```bash
npm run test:e2e           # Run all E2E tests
npm run test:e2e:ui        # Interactive UI mode
npm run test:e2e:debug     # Debug mode
```

- Location: `e2e/`
- Browsers: Chromium, Firefox, WebKit, Mobile
- Screenshots on failure

## API Routes Reference

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/callback` | GET | OAuth callback (Google) |
| `/api/readings/create` | POST | Create reading + deduct credit |
| `/api/readings/process/[id]` | POST | Generate AI response |
| `/api/readings/status/[id]` | GET | Poll reading status |
| `/api/payment/create` | POST | Create Payten session |
| `/api/payment/webhook` | POST | Payten webhook handler |
| `/api/payment/verify` | POST | Verify payment status |
| `/api/livekit/token` | POST | Generate voice session token |
| `/api/admin/users/reset-password` | POST | Admin: reset password |
| `/api/admin/users/add-credits` | POST | Admin: add credits |
| `/api/log-error` | POST | Client error logging |

## Development Workflow

### Git and Deployment

- **Repository**: GitHub (main branch)
- **Deployment**: Automatic Vercel deployment on push to main
- **Important**: Always request confirmation from Aleksandar before pushing to main
- **Domains**: babamara.com, mysticcup.baba-mara.com, fal.baba-mara.com

### Context Management

The project uses `docs/context.md` for tracking development progress. After 3-5 iterations, update it with:
- Date
- Completed work
- Code/architecture changes
- TODO sections

### Key Documentation Files

| File | Purpose |
|------|---------|
| `CLAUDE.md` | AI assistant instructions |
| `PRD.md` | Product requirements |
| `docs/context.md` | Development progress |
| `docs/DEPLOYMENT_GUIDE.md` | Vercel deployment |
| `docs/TESTING_GUIDE.md` | Testing documentation |
| `lib/ai/README.md` | AI integration docs |
| `lib/livekit/README.md` | Voice integration docs |
| `lib/payten/README.md` | Payment integration docs |
| `supabase/README.md` | Database setup guide |

## Legal Requirements

Every language version must display:
> "These readings are generated by an AI-based digital advisor and are intended solely for entertainment and introspective purposes. They are not professional advice."

## TypeScript Configuration

- **Target**: ES2017
- **Module**: esnext with bundler resolution
- **Strict mode**: enabled
- **JSX**: preserve (handled by Next.js)
- **Path mapping**: `@/*` resolves to project root

## Project Status

All 8 development phases are complete:
1. Setup & i18n
2. Authentication (Supabase)
3. User Dashboard
4. AI Reading Engine (Claude/OpenAI)
5. Voice Integration (LiveKit)
6. Payment System (Payten)
7. Admin Panel
8. Production Ready

The platform is fully functional and deployed on Vercel.
