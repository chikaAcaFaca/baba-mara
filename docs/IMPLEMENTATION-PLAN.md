# Baba Mara AI - Implementation Plan

**Version:** 2.0
**Date:** 2026-01-29
**Target:** MVP Launch

---

## 1. Repository Structure (Target State)

```
/baba-mara
│
├── app/                              # Next.js 15 App Router
│   ├── layout.tsx                    # Root layout
│   ├── globals.css                   # Global styles
│   ├── error.tsx                     # Global error boundary
│   │
│   ├── [locale]/                     # Locale routes (en, tr, sr)
│   │   ├── layout.tsx                # Locale layout + i18n provider
│   │   ├── page.tsx                  # Landing page
│   │   ├── not-found.tsx             # 404 page
│   │   │
│   │   ├── auth/                     # Authentication pages
│   │   │   ├── signin/page.tsx       # Sign in (existing)
│   │   │   ├── magic-link/page.tsx   # NEW: Magic link entry
│   │   │   ├── verify/page.tsx       # NEW: Magic link verification
│   │   │   └── callback/page.tsx     # OAuth callback (existing)
│   │   │
│   │   ├── reading/                  # NEW: Coffee reading flow
│   │   │   ├── page.tsx              # Entry point
│   │   │   ├── capture/              # Photo capture
│   │   │   │   ├── page.tsx          # Step 1: First photo
│   │   │   │   └── components/
│   │   │   │       ├── CameraCapture.tsx
│   │   │   │       ├── PhotoGuide.tsx
│   │   │   │       └── ImageUpload.tsx
│   │   │   │
│   │   │   ├── wish/                 # Wish ritual
│   │   │   │   └── page.tsx          # Step 2: Wish + second photo
│   │   │   │
│   │   │   ├── processing/           # AI processing
│   │   │   │   └── page.tsx          # Loading state
│   │   │   │
│   │   │   └── session/              # Voice reading session
│   │   │       ├── page.tsx          # Audio player
│   │   │       └── components/
│   │   │           ├── AudioPlayer.tsx
│   │   │           ├── ReadingVisuals.tsx
│   │   │           └── SessionComplete.tsx
│   │   │
│   │   ├── dashboard/                # User dashboard (existing, modified)
│   │   │   ├── page.tsx              # Dashboard home
│   │   │   ├── history/page.tsx      # Reading history
│   │   │   └── reading/[id]/page.tsx # Reading detail
│   │   │
│   │   ├── payment/                  # Payments (modified for Paddle)
│   │   │   ├── page.tsx              # Payment plans
│   │   │   ├── checkout/page.tsx     # NEW: Paddle checkout wrapper
│   │   │   ├── success/page.tsx      # Success page
│   │   │   └── cancel/page.tsx       # Cancel page
│   │   │
│   │   └── admin/                    # Admin panel (existing)
│   │       └── ...
│   │
│   └── api/                          # API routes
│       ├── auth/
│       │   ├── callback/route.ts     # OAuth callback (existing)
│       │   ├── magic-link/route.ts   # NEW: Send magic link
│       │   └── anonymous/route.ts    # NEW: Create anon session
│       │
│       ├── reading/                  # NEW: Reading API
│       │   ├── create/route.ts       # Create reading session
│       │   ├── upload/route.ts       # Signed upload URLs
│       │   ├── process/route.ts      # Trigger AI processing
│       │   ├── [id]/
│       │   │   ├── status/route.ts   # Check status
│       │   │   └── audio/route.ts    # Stream audio
│       │   └── refund/route.ts       # Auto-refund on failure
│       │
│       ├── payment/                  # Paddle integration
│       │   ├── checkout/route.ts     # NEW: Create Paddle checkout
│       │   ├── webhook/route.ts      # NEW: Paddle webhooks
│       │   └── credits/route.ts      # Check user credits
│       │
│       └── admin/                    # Admin APIs (existing)
│           └── ...
│
├── lib/                              # Utility libraries
│   ├── supabase/
│   │   ├── client.ts                 # Browser client (existing)
│   │   ├── server.ts                 # Server client (existing)
│   │   └── types.ts                  # Types (modified)
│   │
│   ├── paddle/                       # NEW: Paddle integration
│   │   ├── client.ts                 # Paddle SDK client
│   │   ├── products.ts               # Product configurations
│   │   └── webhooks.ts               # Webhook verification
│   │
│   ├── ai/                           # AI modules
│   │   ├── vision.ts                 # NEW: Cup image analysis
│   │   ├── narrative.ts              # NEW: Reading generation
│   │   └── claude.ts                 # Claude client (modified)
│   │
│   ├── tts/
│   │   ├── index.ts                  # TTS orchestration (existing)
│   │   └── streaming.ts              # NEW: Audio streaming
│   │
│   ├── camera/                       # NEW: Camera utilities
│   │   ├── capture.ts                # Camera API wrapper
│   │   └── validation.ts             # Image validation
│   │
│   ├── auth/
│   │   ├── actions.ts                # Server actions (modified)
│   │   └── anonymous.ts              # NEW: Anonymous auth
│   │
│   └── credits/                      # NEW: Credit management
│       ├── check.ts                  # Check credits
│       ├── deduct.ts                 # Deduct credits
│       └── refund.ts                 # Refund credits
│
├── components/                       # Shared components
│   ├── ui/                           # UI primitives
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Modal.tsx
│   │   └── Progress.tsx
│   │
│   ├── camera/                       # NEW: Camera components
│   │   ├── CameraView.tsx
│   │   ├── CaptureOverlay.tsx
│   │   └── PhotoPreview.tsx
│   │
│   ├── audio/                        # NEW: Audio components
│   │   ├── AudioPlayer.tsx
│   │   ├── WaveformVisual.tsx
│   │   └── PlaybackControls.tsx
│   │
│   ├── reading/                      # NEW: Reading UI
│   │   ├── ReadingCard.tsx
│   │   ├── WishRitual.tsx
│   │   └── SessionTimer.tsx
│   │
│   ├── payment/                      # Payment components
│   │   ├── PaddleCheckout.tsx        # NEW: Paddle overlay
│   │   ├── PlanSelector.tsx
│   │   └── CreditDisplay.tsx
│   │
│   └── layout/                       # Layout components
│       ├── Navbar.tsx
│       ├── Footer.tsx
│       └── MysticalBackground.tsx    # NEW: Ambient visuals
│
├── hooks/                            # Custom React hooks
│   ├── useCamera.ts                  # NEW: Camera access
│   ├── useAudioPlayer.ts             # NEW: Audio playback
│   ├── useReadingStatus.ts           # Reading status polling
│   ├── useCredits.ts                 # NEW: Credit state
│   └── usePaddle.ts                  # NEW: Paddle SDK hook
│
├── messages/                         # i18n translations
│   ├── en.json                       # English (modified)
│   ├── tr.json                       # Turkish (modified)
│   └── sr.json                       # Serbian (modified)
│
├── public/                           # Static assets
│   ├── images/
│   │   ├── landing/
│   │   └── ui/
│   ├── audio/
│   │   └── prompts/                  # NEW: Voice prompts
│   │       ├── wish-ritual-en.mp3
│   │       ├── wish-ritual-tr.mp3
│   │       └── wish-ritual-sr.mp3
│   └── manifest.json                 # NEW: PWA manifest
│
├── supabase/                         # Database migrations
│   └── migrations/
│       ├── 20250109_initial_schema.sql
│       └── 20260129_coffee_reading.sql  # NEW
│
├── docs/                             # Documentation
│   ├── MVP-PRD.md                    # Product requirements
│   ├── ARCHITECTURE.md               # System architecture
│   └── IMPLEMENTATION-PLAN.md        # This document
│
├── Configuration files
│   ├── package.json
│   ├── next.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── middleware.ts                 # Auth middleware (modified)
│   └── i18n.ts
│
└── .env.local                        # Environment variables
```

---

## 2. Implementation Phases

### Phase 0: Foundation (Day 1)
**Goal:** Prepare codebase for new features

| Task | File(s) | Effort |
|------|---------|--------|
| Create documentation structure | `/docs/*` | 1h |
| Update database schema | `supabase/migrations/` | 2h |
| Add Paddle SDK | `package.json`, `lib/paddle/` | 2h |
| Update types | `lib/supabase/types.ts` | 1h |
| Configure PWA manifest | `public/manifest.json` | 1h |

**Deliverables:**
- [ ] Database migration for readings table
- [ ] Paddle SDK installed and configured
- [ ] PWA manifest created
- [ ] TypeScript types updated

---

### Phase 1: Authentication Enhancement (Day 2)
**Goal:** Add anonymous auth and magic links

| Task | File(s) | Effort |
|------|---------|--------|
| Anonymous session creation | `lib/auth/anonymous.ts` | 2h |
| Magic link flow | `app/[locale]/auth/magic-link/` | 3h |
| Update middleware | `middleware.ts` | 1h |
| Link anonymous to email | `api/auth/link-account/` | 2h |

**Deliverables:**
- [ ] Users can start without registration
- [ ] Magic link emails work
- [ ] Anonymous accounts persist credits
- [ ] Account linking preserves history

---

### Phase 2: Camera & Photo Capture (Days 3-4)
**Goal:** Guided cup photo capture

| Task | File(s) | Effort |
|------|---------|--------|
| Camera access hook | `hooks/useCamera.ts` | 2h |
| Camera view component | `components/camera/CameraView.tsx` | 3h |
| Photo guide overlay | `components/camera/CaptureOverlay.tsx` | 2h |
| Image validation | `lib/camera/validation.ts` | 3h |
| Upload to Supabase | `api/reading/upload/` | 2h |
| Capture page UI | `app/[locale]/reading/capture/` | 4h |

**Deliverables:**
- [ ] Camera access works on mobile browsers
- [ ] Guide overlay shows correct positioning
- [ ] Images validate before upload
- [ ] Upload works with signed URLs
- [ ] Fallback to file input works

---

### Phase 3: Wish Ritual Flow (Day 5)
**Goal:** Guided wish ritual with second photo

| Task | File(s) | Effort |
|------|---------|--------|
| Voice prompt audio | `public/audio/prompts/` | 1h |
| Wish ritual component | `components/reading/WishRitual.tsx` | 3h |
| Meditation timer | `components/ui/MeditationTimer.tsx` | 1h |
| Wish page UI | `app/[locale]/reading/wish/` | 3h |

**Deliverables:**
- [ ] Voice instruction plays automatically
- [ ] 5-second meditation countdown
- [ ] Second photo capture required
- [ ] Both photos linked to reading

---

### Phase 4: AI Vision & Narrative (Days 6-7)
**Goal:** Cup analysis and reading generation

| Task | File(s) | Effort |
|------|---------|--------|
| Vision analysis prompt | `lib/ai/vision.ts` | 4h |
| Symbol extraction | `lib/ai/vision.ts` | 2h |
| Narrative generator | `lib/ai/narrative.ts` | 4h |
| Reading prompts (3 locales) | `lib/ai/prompts/` | 3h |
| Process API route | `api/reading/process/` | 3h |
| Status polling | `api/reading/[id]/status/` | 2h |

**Deliverables:**
- [ ] Claude analyzes cup images
- [ ] Symbols extracted as JSON
- [ ] Narrative generated (~1000 words)
- [ ] Wish outcome determined
- [ ] Status endpoint works

---

### Phase 5: Audio Generation & Playback (Days 8-9)
**Goal:** Voice reading with mystical UI

| Task | File(s) | Effort |
|------|---------|--------|
| TTS streaming | `lib/tts/streaming.ts` | 4h |
| Audio upload | `api/reading/[id]/audio/` | 2h |
| Audio player hook | `hooks/useAudioPlayer.ts` | 3h |
| Player component | `components/audio/AudioPlayer.tsx` | 4h |
| Visual effects | `components/reading/ReadingVisuals.tsx` | 3h |
| Session page UI | `app/[locale]/reading/session/` | 4h |

**Deliverables:**
- [ ] TTS generates audio from narrative
- [ ] Audio streams without buffering
- [ ] Player shows progress
- [ ] Mystical visuals during playback
- [ ] Session completion tracked

---

### Phase 6: Paddle Payments (Days 10-11)
**Goal:** Full payment integration

| Task | File(s) | Effort |
|------|---------|--------|
| Paddle client setup | `lib/paddle/client.ts` | 2h |
| Product configuration | `lib/paddle/products.ts` | 1h |
| Checkout creation | `api/payment/checkout/` | 3h |
| Webhook handler | `api/payment/webhook/` | 4h |
| Credit management | `lib/credits/` | 3h |
| Payment UI update | `app/[locale]/payment/` | 3h |
| Paddle checkout component | `components/payment/PaddleCheckout.tsx` | 2h |

**Deliverables:**
- [ ] Paddle checkout overlay works
- [ ] Webhooks verified and processed
- [ ] Credits added on payment
- [ ] Subscription renewals handled
- [ ] Refunds processed

---

### Phase 7: End-to-End Flow (Days 12-13)
**Goal:** Complete user journey

| Task | File(s) | Effort |
|------|---------|--------|
| Landing page update | `app/[locale]/page.tsx` | 3h |
| Credit check before reading | Flow integration | 2h |
| Auto-refund on failure | `api/reading/refund/` | 2h |
| Reading history update | `app/[locale]/dashboard/history/` | 2h |
| Error handling | All pages | 3h |
| Loading states | All pages | 2h |
| Translations update | `messages/*.json` | 3h |

**Deliverables:**
- [ ] Full flow works end-to-end
- [ ] Credit gating works
- [ ] Failures refund automatically
- [ ] History shows completed readings
- [ ] All text translated

---

### Phase 8: Polish & Testing (Days 14-15)
**Goal:** Production-ready quality

| Task | File(s) | Effort |
|------|---------|--------|
| Mobile testing (iOS/Android) | - | 4h |
| PWA testing | - | 2h |
| Performance optimization | Various | 3h |
| Error boundary updates | `app/error.tsx` | 2h |
| Legal disclaimers | Footer, ToS | 2h |
| Smoke tests | `e2e/` | 3h |

**Deliverables:**
- [ ] Works on iOS Safari
- [ ] Works on Android Chrome
- [ ] PWA installable
- [ ] No console errors
- [ ] Disclaimers visible

---

## 3. Iteration Breakdown

### v0.1 - Foundation (Days 1-2)
```
Focus: Infrastructure setup
- Database schema updated
- Paddle configured
- Anonymous auth working
- Magic link functional
```

### v0.2 - Capture (Days 3-5)
```
Focus: Photo capture flow
- Camera API integrated
- Guided capture working
- Wish ritual complete
- Images uploading
```

### v0.3 - AI Core (Days 6-9)
```
Focus: AI processing
- Vision analysis working
- Narrative generation working
- TTS producing audio
- Audio playback functional
```

### v0.4 - Payments (Days 10-11)
```
Focus: Monetization
- Paddle integration complete
- Credits system working
- Subscription handling
- Refund automation
```

### v1.0 - MVP (Days 12-15)
```
Focus: Production ready
- Full flow tested
- All locales working
- Mobile optimized
- PWA functional
- Legal compliant
```

---

## 4. Critical Path

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CRITICAL PATH                                 │
└─────────────────────────────────────────────────────────────────────┘

Day 1  ───▶ Day 3  ───▶ Day 6  ───▶ Day 8  ───▶ Day 10 ───▶ Day 12
  │           │           │           │           │           │
  ▼           ▼           ▼           ▼           ▼           ▼
Schema     Camera      Vision      TTS       Paddle      E2E
Setup      Capture     Analysis    Audio     Checkout    Testing

BLOCKERS:
- Camera API → Vision Analysis (need photos)
- Vision Analysis → Narrative → TTS (sequential)
- TTS → Audio Playback (need audio)
- Paddle → Credit System (need payments)
```

---

## 5. Dependencies & External Services

### NPM Packages to Add

```json
{
  "dependencies": {
    "@paddle/paddle-js": "^1.0.0",      // Paddle checkout SDK
    "browser-image-compression": "^2.0.0" // Image compression
  }
}
```

### External Services Required

| Service | Purpose | Setup Required |
|---------|---------|----------------|
| Paddle | Payments | Account + API keys |
| Claude API | Vision + Narrative | API key (existing) |
| OpenAI | TTS | API key (existing) |
| Supabase | Auth + DB + Storage | Configured (existing) |

### Environment Variables to Add

```bash
# Paddle
PADDLE_API_KEY=
PADDLE_WEBHOOK_SECRET=
NEXT_PUBLIC_PADDLE_CLIENT_TOKEN=
NEXT_PUBLIC_PADDLE_ENVIRONMENT=sandbox  # or production

# Product IDs (from Paddle dashboard)
PADDLE_PRODUCT_SINGLE_READING=pri_xxx
PADDLE_PRODUCT_SUBSCRIPTION=pri_xxx
PADDLE_PRODUCT_TOPUP=pri_xxx
```

---

## 6. Database Migration

```sql
-- Migration: 20260129_coffee_reading.sql

-- Update readings table for coffee cup flow
ALTER TABLE readings
ADD COLUMN IF NOT EXISTS image_url_1 TEXT,
ADD COLUMN IF NOT EXISTS image_url_2 TEXT,
ADD COLUMN IF NOT EXISTS symbols_extracted JSONB,
ADD COLUMN IF NOT EXISTS wish_outcome TEXT
    CHECK (wish_outcome IN ('yes', 'delayed', 'blocked')),
ADD COLUMN IF NOT EXISTS was_refunded BOOLEAN DEFAULT false;

-- Update users for anonymous auth
ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS anonymous_expires_at TIMESTAMPTZ;

-- Update transactions for Paddle
ALTER TABLE transactions
ADD COLUMN IF NOT EXISTS paddle_transaction_id TEXT,
ADD COLUMN IF NOT EXISTS paddle_checkout_id TEXT,
ADD COLUMN IF NOT EXISTS paddle_subscription_id TEXT,
DROP COLUMN IF EXISTS payten_transaction_id,
DROP COLUMN IF EXISTS payten_order_id,
DROP COLUMN IF EXISTS payten_status;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_readings_images
ON readings(image_url_1, image_url_2);

CREATE INDEX IF NOT EXISTS idx_users_anonymous
ON users(is_anonymous, anonymous_expires_at);
```

---

## 7. Testing Strategy

### Unit Tests (Jest)
```
lib/
├── ai/vision.test.ts         # Vision analysis
├── ai/narrative.test.ts      # Narrative generation
├── camera/validation.test.ts # Image validation
├── credits/deduct.test.ts    # Credit operations
└── paddle/webhooks.test.ts   # Webhook verification
```

### Integration Tests (Playwright)
```
e2e/
├── auth/anonymous.spec.ts    # Anonymous flow
├── auth/magic-link.spec.ts   # Magic link flow
├── reading/capture.spec.ts   # Photo capture
├── reading/full-flow.spec.ts # End-to-end reading
└── payment/checkout.spec.ts  # Payment flow
```

### Manual Testing Checklist
- [ ] iOS Safari camera access
- [ ] Android Chrome camera access
- [ ] Image upload fallback
- [ ] Audio playback quality
- [ ] Paddle checkout modal
- [ ] Subscription renewal
- [ ] Error states and refunds

---

## 8. Rollout Plan

### Stage 1: Internal Testing (Day 14)
- Team testing
- Bug fixes
- Performance tuning

### Stage 2: Soft Launch (Day 15)
- Limited traffic (TR locale only)
- Monitor error rates
- Gather feedback

### Stage 3: Full Launch (Day 16+)
- Enable all locales
- Marketing push
- Monitor metrics

---

## 9. Success Metrics (Post-Launch)

### Week 1 Targets
- 100 completed readings
- < 5% AI failure rate
- < 2% payment failure rate
- Avg session: 4-5 minutes

### Month 1 Targets
- 1000 DAU
- 5% payment conversion
- < 3 critical bugs
- 4.0+ app store rating (if listed)
