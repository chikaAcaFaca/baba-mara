# Baba Mara AI - System Architecture

**Version:** 2.0
**Date:** 2026-01-29
**Status:** MVP Architecture

---

## 1. High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              BABA MARA AI - SYSTEM OVERVIEW                      │
└─────────────────────────────────────────────────────────────────────────────────┘

    ┌──────────────┐         ┌──────────────┐         ┌──────────────┐
    │   Browser    │         │   Mobile     │         │   PWA        │
    │   (Next.js)  │         │   Browser    │         │   Install    │
    └──────┬───────┘         └──────┬───────┘         └──────┬───────┘
           │                        │                        │
           └────────────────────────┼────────────────────────┘
                                    │
                                    ▼
    ┌─────────────────────────────────────────────────────────────────────────────┐
    │                           VERCEL EDGE NETWORK                                │
    │  ┌─────────────────────────────────────────────────────────────────────┐    │
    │  │                      Next.js 15 Application                          │    │
    │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  │    │
    │  │  │   Pages     │  │    API      │  │  Middleware │  │   Static   │  │    │
    │  │  │  (App Dir)  │  │   Routes    │  │   (Auth)    │  │   Assets   │  │    │
    │  │  └─────────────┘  └─────────────┘  └─────────────┘  └────────────┘  │    │
    │  └─────────────────────────────────────────────────────────────────────┘    │
    └─────────────────────────────────────────────────────────────────────────────┘
                                    │
           ┌────────────────────────┼────────────────────────┐
           │                        │                        │
           ▼                        ▼                        ▼
    ┌──────────────┐         ┌──────────────┐         ┌──────────────┐
    │   Supabase   │         │   Paddle     │         │   AI Stack   │
    │              │         │              │         │              │
    │  • Auth      │         │  • Checkout  │         │  • Claude    │
    │  • Database  │         │  • Webhooks  │         │  • OpenAI    │
    │  • Storage   │         │  • Billing   │         │    TTS       │
    │  • Edge Fn   │         │              │         │              │
    └──────────────┘         └──────────────┘         └──────────────┘
```

---

## 2. Request Flow Diagrams

### 2.1 Authentication Flow (Anonymous + Magic Link)

```
┌─────────────────────────────────────────────────────────────────────┐
│                     AUTHENTICATION FLOW                              │
└─────────────────────────────────────────────────────────────────────┘

ANONYMOUS SESSION (Default):
┌────────┐     ┌────────────┐     ┌──────────┐
│ Client │────▶│ Next.js    │────▶│ Supabase │
│        │     │ Middleware │     │ Auth     │
└────────┘     └────────────┘     └──────────┘
    │                                   │
    │  1. First visit                   │
    │  2. Check session cookie          │
    │  3. No session → Create anon      │
    │  4. Return session token          │
    │◀──────────────────────────────────┘
    │
    │  User now has anonymous identity
    │  Can proceed to reading flow

MAGIC LINK (Account Persistence):
┌────────┐     ┌────────────┐     ┌──────────┐     ┌─────────┐
│ Client │────▶│ API Route  │────▶│ Supabase │────▶│ Email   │
│        │     │ /auth/link │     │ Auth     │     │ Provider│
└────────┘     └────────────┘     └──────────┘     └─────────┘
    │                                                    │
    │  1. User enters email                              │
    │  2. Send magic link request                        │
    │  3. Supabase sends email                           │
    │  4. User clicks link                               │
    │◀───────────────────────────────────────────────────┘
    │
    │  5. Redirect to /auth/callback
    │  6. Exchange code for session
    │  7. Link anon account if exists
```

### 2.2 Coffee Cup Reading Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                    COFFEE CUP READING FLOW                           │
└─────────────────────────────────────────────────────────────────────┘

Step 1: Photo Capture
┌────────┐     ┌────────────┐     ┌──────────┐
│ Camera │────▶│ Validation │────▶│ Supabase │
│  API   │     │ Component  │     │ Storage  │
└────────┘     └────────────┘     └──────────┘
    │               │                   │
    │ Capture       │ Check:            │ Store:
    │ image         │ • Centered        │ • Encrypted
    │               │ • Brightness      │ • User-linked
    │               │ • Full cup        │ • Temp URL
    │               │   visible         │

Step 2: Wish Ritual
┌────────┐     ┌────────────┐     ┌──────────┐
│ Audio  │────▶│ Meditation │────▶│ Photo #2 │
│ Prompt │     │ Timer (5s) │     │ Capture  │
└────────┘     └────────────┘     └──────────┘
    │               │                   │
    │ "Focus on     │ Visual            │ Second
    │  your wish"   │ countdown         │ photo
    │               │                   │ required

Step 3: AI Processing
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│ Photos   │────▶│ Claude   │────▶│ Narrative│────▶│ OpenAI   │
│ (2)      │     │ Vision   │     │ Generator│     │ TTS      │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
    │                 │                 │                │
    │ Send both       │ Extract:        │ Generate:      │ Convert:
    │ images          │ • Symbols       │ • Past         │ • Streaming
    │                 │ • Patterns      │ • Present      │   audio
    │                 │ • Positions     │ • Future       │ • Chunked
    │                 │                 │ • Wish result  │   delivery

Step 4: Audio Playback
┌──────────┐     ┌──────────┐     ┌──────────┐
│ Audio    │────▶│ Player   │────▶│ Complete │
│ Stream   │     │ UI       │     │ Screen   │
└──────────┘     └──────────┘     └──────────┘
    │                 │                 │
    │ Chunked         │ Mystical        │ Save to
    │ delivery        │ visualization   │ history
    │ ~5 min          │ progress bar    │
```

### 2.3 Payment Flow (Paddle)

```
┌─────────────────────────────────────────────────────────────────────┐
│                        PAYMENT FLOW (PADDLE)                         │
└─────────────────────────────────────────────────────────────────────┘

Purchase Flow:
┌────────┐     ┌────────────┐     ┌──────────┐     ┌──────────┐
│ Client │────▶│ Paddle     │────▶│ Payment  │────▶│ Webhook  │
│        │     │ Checkout   │     │ Complete │     │ Handler  │
└────────┘     └────────────┘     └──────────┘     └──────────┘
    │               │                   │                │
    │ 1. Select     │ 2. Paddle         │ 3. Success     │ 4. Verify
    │    plan       │    overlay        │    redirect    │    signature
    │               │    handles        │                │
    │               │    payment        │                │ 5. Credit user
    │               │                   │                │
    │◀──────────────────────────────────────────────────┘
    │ 6. Reading enabled

Subscription Renewal:
┌──────────┐     ┌──────────┐     ┌──────────┐
│ Paddle   │────▶│ Webhook  │────▶│ Supabase │
│ (Auto)   │     │ Handler  │     │ Database │
└──────────┘     └──────────┘     └──────────┘
    │                 │                 │
    │ Monthly         │ Verify          │ Reset
    │ charge          │ + process       │ credits
    │                 │                 │ to 12
```

---

## 3. Data Architecture

### 3.1 Database Schema (Supabase PostgreSQL)

```sql
-- Core tables for MVP

-- Users (extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id),
    email TEXT,
    full_name TEXT,
    locale TEXT DEFAULT 'sr' CHECK (locale IN ('en', 'tr', 'sr')),

    -- Credit system
    available_credits INTEGER DEFAULT 0,
    total_credits_purchased INTEGER DEFAULT 0,

    -- Account type
    is_anonymous BOOLEAN DEFAULT true,
    is_admin BOOLEAN DEFAULT false,

    -- Subscription
    subscription_id UUID REFERENCES subscriptions(id),
    subscription_status TEXT,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_reading_at TIMESTAMPTZ
);

-- Coffee Cup Readings
CREATE TABLE public.readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),

    -- Images
    image_url_1 TEXT NOT NULL,  -- First cup photo
    image_url_2 TEXT NOT NULL,  -- Wish ritual photo

    -- AI Analysis
    symbols_extracted JSONB,     -- Vision analysis results
    narrative_text TEXT,         -- Full reading text
    audio_url TEXT,              -- Generated audio file

    -- Reading content
    locale TEXT NOT NULL,
    wish_outcome TEXT CHECK (wish_outcome IN ('yes', 'delayed', 'blocked')),

    -- Status
    status TEXT DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,

    -- Billing
    credits_used INTEGER DEFAULT 1,
    was_refunded BOOLEAN DEFAULT false,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_seconds INTEGER
);

-- Transactions (Paddle)
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),

    -- Transaction details
    transaction_type TEXT NOT NULL
        CHECK (transaction_type IN ('single_reading', 'top_up', 'subscription', 'refund')),
    amount DECIMAL(10,2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    credits_purchased INTEGER,

    -- Paddle details
    paddle_transaction_id TEXT UNIQUE,
    paddle_checkout_id TEXT,
    paddle_subscription_id TEXT,

    -- Status
    status TEXT DEFAULT 'pending'
        CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Subscriptions
CREATE TABLE public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),

    -- Paddle subscription
    paddle_subscription_id TEXT UNIQUE NOT NULL,
    paddle_customer_id TEXT,

    -- Plan details
    plan_type TEXT DEFAULT 'monthly',
    price DECIMAL(10,2) NOT NULL,
    currency TEXT DEFAULT 'USD',

    -- Credits
    credits_per_month INTEGER DEFAULT 12,
    credits_remaining INTEGER DEFAULT 12,

    -- Billing cycle
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,

    -- Status
    status TEXT DEFAULT 'active'
        CHECK (status IN ('active', 'cancelled', 'past_due', 'paused')),
    cancelled_at TIMESTAMPTZ,

    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_readings_user_id ON readings(user_id);
CREATE INDEX idx_readings_status ON readings(status);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_paddle_id ON transactions(paddle_transaction_id);
```

### 3.2 Storage Structure (Supabase Storage)

```
supabase-storage/
├── cup-images/
│   └── {user_id}/
│       └── {reading_id}/
│           ├── photo-1.jpg      # First cup photo
│           └── photo-2.jpg      # Wish ritual photo
│
├── audio/
│   └── {user_id}/
│       └── {reading_id}/
│           └── reading.mp3      # Generated audio
│
└── temp/
    └── {upload_id}.jpg          # Temporary uploads (24h TTL)
```

**Storage Policies:**
- cup-images: User can only access own images
- audio: User can only access own audio
- temp: Public upload, auto-delete after 24h
- All files encrypted at rest

---

## 4. API Architecture

### 4.1 API Routes Structure

```
/api/
├── auth/
│   ├── callback/route.ts       # OAuth callback
│   └── magic-link/route.ts     # Send magic link
│
├── reading/
│   ├── create/route.ts         # Start new reading
│   ├── upload/route.ts         # Upload cup images
│   ├── process/route.ts        # Trigger AI processing
│   └── [id]/
│       ├── status/route.ts     # Check processing status
│       └── audio/route.ts      # Stream audio
│
├── payment/
│   ├── create-checkout/route.ts  # Create Paddle checkout
│   ├── webhook/route.ts          # Paddle webhook handler
│   └── credits/route.ts          # Check user credits
│
└── admin/
    ├── users/route.ts            # User management
    └── refund/route.ts           # Manual refund
```

### 4.2 Key API Endpoints

#### POST /api/reading/create
```typescript
// Request
{
  locale: 'tr' | 'en' | 'sr'
}

// Response
{
  reading_id: string,
  upload_urls: {
    photo1: string,  // Signed upload URL
    photo2: string   // Signed upload URL
  }
}
```

#### POST /api/reading/process
```typescript
// Request
{
  reading_id: string
}

// Response
{
  status: 'processing',
  estimated_seconds: 15
}

// Webhook/Polling Response
{
  status: 'completed',
  audio_url: string,
  duration_seconds: number
}
```

#### POST /api/payment/create-checkout
```typescript
// Request
{
  product_type: 'single' | 'subscription' | 'top_up',
  success_url: string,
  cancel_url: string
}

// Response
{
  checkout_url: string,
  transaction_id: string
}
```

---

## 5. AI Pipeline Architecture

### 5.1 Vision Analysis (Claude 3.5 Sonnet)

```typescript
// Prompt structure for coffee cup analysis
const VISION_ANALYSIS_PROMPT = `
You are an expert Turkish coffee cup reader (falcı).
Analyze this coffee cup image and extract symbols.

Return JSON with:
{
  "symbols": [
    {
      "name": "bird",
      "position": "rim",
      "meaning": "news coming",
      "confidence": 0.85
    }
  ],
  "overall_clarity": 0.8,
  "dominant_theme": "travel",
  "wish_indicator": "positive" | "neutral" | "blocked"
}
`;
```

### 5.2 Narrative Generation

```typescript
// Prompt for reading generation
const NARRATIVE_PROMPT = `
You are Baba Mara, a wise Turkish coffee fortune teller.
Personality: warm, mystical, grandmother-like, speaks in riddles.

Generate a 5-minute reading based on these symbols:
${JSON.stringify(symbols)}

Structure:
1. Opening blessing (30 seconds)
2. Past reading (60 seconds)
3. Present situation (60 seconds)
4. Near future (60 seconds)
5. Wish outcome: ${wishIndicator} (30 seconds)
6. Closing blessing (30 seconds)

Locale: ${locale}
Output: Full reading text, ~1000 words
`;
```

### 5.3 TTS Pipeline

```typescript
// OpenAI TTS configuration
const TTS_CONFIG = {
  model: 'tts-1',
  voice: {
    tr: 'nova',    // Warm female
    en: 'shimmer', // Mystical female
    sr: 'nova'     // Warm female
  },
  speed: 0.9,      // Slightly slower for mystical effect
  response_format: 'mp3'
};
```

---

## 6. Security Architecture

### 6.1 Authentication & Authorization

```
┌─────────────────────────────────────────────────────────────────────┐
│                     SECURITY LAYERS                                  │
└─────────────────────────────────────────────────────────────────────┘

Layer 1: Edge (Vercel)
├── Rate limiting (100 req/min per IP)
├── DDoS protection
└── SSL/TLS termination

Layer 2: Middleware (Next.js)
├── Session validation
├── Route protection
├── CSRF protection
└── Locale validation

Layer 3: API Routes
├── JWT verification
├── User authorization
├── Input validation
└── Audit logging

Layer 4: Database (Supabase RLS)
├── Row-level security
├── User isolation
└── Admin policies
```

### 6.2 Data Protection

| Data Type | Protection | Retention |
|-----------|------------|-----------|
| Cup images | Encrypted, user-isolated | 30 days |
| Audio files | Encrypted, user-isolated | Indefinite |
| User PII | Encrypted | Until deletion request |
| Payments | Paddle handles | N/A |
| Sessions | HTTP-only cookies | 7 days |

---

## 7. Deployment Architecture

### 7.1 Infrastructure

```
┌─────────────────────────────────────────────────────────────────────┐
│                     DEPLOYMENT TOPOLOGY                              │
└─────────────────────────────────────────────────────────────────────┘

                    ┌─────────────────┐
                    │   Cloudflare    │
                    │   (DNS + CDN)   │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│ fal.baba-     │    │ mysticcup.    │    │ baba-mara.com │
│ mara.com      │    │ baba-mara.com │    │               │
│ (Turkish)     │    │ (English)     │    │ (Serbian)     │
└───────┬───────┘    └───────┬───────┘    └───────┬───────┘
        │                    │                    │
        └────────────────────┼────────────────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │     Vercel      │
                    │   Edge Network  │
                    │                 │
                    │  • Auto-scaling │
                    │  • Edge caching │
                    │  • Serverless   │
                    └────────┬────────┘
                             │
           ┌─────────────────┼─────────────────┐
           │                 │                 │
           ▼                 ▼                 ▼
    ┌────────────┐    ┌────────────┐    ┌────────────┐
    │  Supabase  │    │   Paddle   │    │   Claude   │
    │  (EU-West) │    │  (Global)  │    │  (Anthropic│
    │            │    │            │    │   API)     │
    └────────────┘    └────────────┘    └────────────┘
```

### 7.2 Environment Configuration

```bash
# Production (.env.production)
NODE_ENV=production

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Paddle
PADDLE_API_KEY=live_xxx
PADDLE_WEBHOOK_SECRET=pdl_xxx
NEXT_PUBLIC_PADDLE_CLIENT_TOKEN=xxx
PADDLE_PRODUCT_SINGLE=pri_xxx
PADDLE_PRODUCT_SUBSCRIPTION=pri_xxx
PADDLE_PRODUCT_TOPUP=pri_xxx

# AI
ANTHROPIC_API_KEY=sk-ant-xxx
OPENAI_API_KEY=sk-xxx

# Feature flags
ENABLE_ANONYMOUS_AUTH=true
ENABLE_MAGIC_LINK=true
MAX_IMAGE_SIZE_MB=10
READING_TIMEOUT_SECONDS=120
```

---

## 8. Monitoring & Observability

### 8.1 Logging Strategy

```
┌─────────────────────────────────────────────────────────────────────┐
│                      OBSERVABILITY STACK                             │
└─────────────────────────────────────────────────────────────────────┘

Application Logs (Vercel)
├── Request/response logging
├── Error tracking
├── Performance metrics
└── Edge function logs

Database Logs (Supabase)
├── Query performance
├── Auth events
├── Storage operations
└── Edge function execution

Business Metrics (Custom)
├── Reading completion rate
├── Payment conversion
├── AI success rate
├── Average session duration
```

### 8.2 Error Handling

```typescript
// Error categories
enum ErrorType {
  AUTH_ERROR = 'auth_error',
  PAYMENT_ERROR = 'payment_error',
  AI_ERROR = 'ai_error',
  UPLOAD_ERROR = 'upload_error',
  VALIDATION_ERROR = 'validation_error'
}

// Auto-refund conditions
const REFUND_CONDITIONS = [
  'AI_TIMEOUT',
  'AI_CONTENT_ERROR',
  'TTS_FAILURE',
  'AUDIO_GENERATION_FAILED'
];
```

---

## 9. Performance Optimization

### 9.1 Caching Strategy

| Resource | Cache Location | TTL |
|----------|---------------|-----|
| Static assets | Vercel Edge | 1 year |
| API responses | None (dynamic) | - |
| Translations | Build-time | Deploy |
| User session | Cookie | 7 days |
| Audio files | Supabase CDN | 1 year |

### 9.2 Loading Optimization

```typescript
// Image upload optimization
const IMAGE_CONFIG = {
  maxSize: 10 * 1024 * 1024,  // 10MB
  formats: ['jpg', 'jpeg', 'png', 'heic'],
  compression: {
    quality: 0.8,
    maxWidth: 2048,
    maxHeight: 2048
  }
};

// Audio streaming
const AUDIO_CONFIG = {
  chunkSize: 32 * 1024,  // 32KB chunks
  preloadSeconds: 5,
  format: 'mp3',
  bitrate: 128
};
```

---

## 10. Disaster Recovery

### 10.1 Backup Strategy

| Data | Frequency | Retention | Recovery Time |
|------|-----------|-----------|---------------|
| Database | Daily | 30 days | < 1 hour |
| User data | Real-time (Supabase) | 30 days | < 1 hour |
| Configurations | Git | Indefinite | < 5 min |
| Secrets | Vercel + backup | N/A | < 15 min |

### 10.2 Failure Modes

| Failure | Impact | Mitigation |
|---------|--------|------------|
| Claude API down | No readings | Queue + retry, user notification |
| Supabase down | Full outage | Status page, maintenance mode |
| Paddle down | No payments | Free readings mode |
| Vercel down | Full outage | Rely on Vercel SLA |
