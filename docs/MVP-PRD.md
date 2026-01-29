# Baba Mara AI - MVP Product Requirements Document

**Version:** 2.0 (Coffee Cup Reading Focus)
**Date:** 2026-01-29
**Author:** Technical Lead
**Status:** Implementation Ready

---

## 1. Executive Summary

**Baba Mara AI** is a mobile-first PWA that delivers AI-generated voice fortune readings based on Turkish coffee cup photos. The experience is ritual-based (~5 minutes), mystical, and monetized via micro-transactions through Paddle.

### Key Differentiators
- **Photo-guided ritual**: Step-by-step coffee cup photography with strict requirements
- **Voice-only output**: No text chat, purely audio mystical experience
- **Wish ritual**: Second photo after "poking" the cup with a wish
- **Persona-driven AI**: "Baba Mara" - wise, mystical, calm, traditional

### Success Metrics (MVP)
- Session completion rate > 70%
- Average session length: 3-5 minutes
- Payment conversion rate > 5% of completed sessions
- Latency to first audio < 15 seconds

---

## 2. User Journey (Core Flow)

```
┌─────────────────────────────────────────────────────────────────────┐
│                        BABA MARA USER FLOW                          │
└─────────────────────────────────────────────────────────────────────┘

[Landing Page] → [Auth] → [Photo #1] → [Wish Ritual] → [Photo #2] → [AI Session] → [Complete]
     │              │          │             │              │             │
     │              │          │             │              │             │
     ▼              ▼          ▼             ▼              ▼             ▼
  Localized     Minimal    Camera/      Voice        Second       5-min
  TR/EN/SR     friction    Upload      guides       photo       voice
                                       user                     reading
```

### Step 1: Landing Page
- Localized content (TR/EN/SR)
- Hero with mystical imagery
- Single CTA: **"See Your Fortune"** / "Falına Bak" / "Pogledaj Svoju Sudbinu"
- Social proof and testimonials
- Legal disclaimer in footer

### Step 2: Authentication
- **Primary**: Anonymous session (auto-generated, no friction)
- **Optional**: Email magic link (for account persistence)
- **OAuth**: Google sign-in (existing users)
- User identity only required for credit tracking and history

### Step 3: Coffee Cup Photo #1
**Guided capture with strict validation:**

```
┌──────────────────────────────────────┐
│  📸 PHOTO REQUIREMENTS               │
├──────────────────────────────────────┤
│  ✓ Directly from above              │
│  ✓ Flash ON                         │
│  ✓ Entire inner cup visible         │
│  ✓ No shadows on reading surface    │
│  ✓ Cup centered in frame            │
└──────────────────────────────────────┘
```

**Options:**
- Take photo in-app (Camera API with guided overlay)
- Upload existing image (with same validation)

**Image Storage:** Encrypted, secure, user-associated

### Step 4: Wish Ritual (Photo #2)

**Voice instruction from Baba Mara:**
> "Şimdi bir dilek tut, fincanı parmağınla işaretle ve ikinci fotoğrafı çek."
> "Now focus on your wish, poke the cup, and take another photo."

- 5-second meditation pause
- User physically touches cup with finger
- Second photo captures the "marked" cup
- Required to proceed (enforced)

### Step 5: AI Fortune Session (~5 minutes)

**Format:** Voice-only (no text output in MVP)

**AI Persona - Baba Mara:**
- Wise grandmother figure
- Mystical, calming tone
- Traditional coffee reading vocabulary
- Speaks in chosen locale

**Content Structure:**
1. Opening blessing (~30s)
2. Past reading - symbols interpretation (~60s)
3. Present situation (~60s)
4. Near future prediction (~60s)
5. Wish outcome: "Yes" / "Delayed" / "Blocked" (~30s)
6. Closing blessing (~30s)

**Latency Requirements:**
- Max 15 seconds before audio starts
- Streaming audio (chunked delivery)
- If AI fails → auto-refund credit + apology message

---

## 3. Monetization Model

### Pricing Tiers

| Option | Price | Value | Paddle Product Type |
|--------|-------|-------|---------------------|
| Single Reading | $1.99 | 1 credit | One-time purchase |
| Subscription | $9.99/month | 12 readings/month | Recurring |
| Top-up Pack | $9.99 | 10 credits | One-time purchase |

### Credit System
- 1 credit = 1 reading
- Credits deducted **before** session starts
- Auto-refund on AI failure
- Subscription credits reset monthly (don't roll over)

### Payment Flow
```
[Select Plan] → [Paddle Checkout] → [Webhook] → [Credit User] → [Redirect to App]
```

---

## 4. Technical Decisions

### 4.1 Backend: Keep Supabase (NOT Firebase)

**Rationale:** The existing codebase has full Supabase integration:
- Authentication (email, Google OAuth, anonymous)
- Database with RLS policies
- Storage for images and audio
- Edge functions capability

**Switching to Firebase would require:**
- Complete auth system rewrite
- Database schema migration
- Storage migration
- 2-3 weeks of rework

**Decision:** Keep Supabase. It's production-ready and fully functional.

### 4.2 Payments: Migrate to Paddle

**Current:** Payten integration
**Target:** Paddle

**Paddle Benefits:**
- Merchant of Record (handles VAT, invoicing, compliance)
- ~10% fee for micro-transactions
- Built-in subscription management
- Excellent webhook system
- Global payment methods

**Migration Scope:** Replace Payten client with Paddle SDK

### 4.3 AI Pipeline

```
┌─────────────────────────────────────────────────────────────────────┐
│                       AI PROCESSING PIPELINE                        │
└─────────────────────────────────────────────────────────────────────┘

[Photo #1 + #2] → [Vision Analysis] → [Symbol Extraction] → [Narrative] → [TTS] → [Audio Stream]
                        │                    │                  │             │
                        ▼                    ▼                  ▼             ▼
                   Claude 3.5           JSON symbols      Mystical        OpenAI TTS
                   Vision API            structured        prose           streaming
```

**Components:**
- **Vision Analysis:** Claude 3.5 Sonnet (multimodal)
- **Narrative Generation:** Claude 3.5 Sonnet with custom prompt
- **Text-to-Speech:** OpenAI TTS (cost: $0.015/1k chars) or ElevenLabs
- **Streaming:** Chunked audio delivery for low latency

### 4.4 Voice Architecture

**For MVP:** Pre-generated audio (not real-time conversation)

**Why not LiveKit for MVP:**
- User doesn't speak during reading
- Pre-generated audio is simpler and cheaper
- Reduces complexity significantly
- LiveKit can be added post-MVP for interactive Q&A

**Flow:**
1. AI generates full reading text
2. TTS converts to audio chunks
3. Audio streams to client
4. Client plays sequentially

---

## 5. Feature Scope

### 5.1 In Scope (MVP)

| Feature | Priority | Notes |
|---------|----------|-------|
| Landing page (3 locales) | P0 | Existing, needs polish |
| Anonymous auth | P0 | New - minimal friction |
| Email magic link | P1 | New - account persistence |
| Camera capture (guided) | P0 | New - core feature |
| Image upload | P1 | Fallback option |
| Photo validation UI | P0 | New - guides user |
| Wish ritual flow | P0 | New - core feature |
| AI vision analysis | P0 | New - core feature |
| Voice reading generation | P0 | Existing TTS, new prompts |
| Audio playback UI | P0 | New - mystical player |
| Paddle payments | P0 | Replace Payten |
| Credit system | P0 | Existing, works |
| Reading history | P1 | Existing |
| PWA manifest | P1 | New - installable |
| Error handling + refunds | P0 | Critical for UX |

### 5.2 Out of Scope (Post-MVP)

- Real-time voice conversation (LiveKit)
- Video avatar (Heygen)
- Tarot card readings
- Social sharing
- Referral program
- Multi-photo sessions
- Admin analytics dashboard
- Push notifications
- Offline mode

---

## 6. Non-Functional Requirements

### Performance
- Time to first audio: < 15 seconds
- Image upload: < 5 seconds for 5MB
- Page load (LCP): < 2.5 seconds
- Audio streaming: No buffering interruptions

### Reliability
- Uptime: 99.5%
- AI failure rate: < 5%
- Auto-refund on failure: 100% automated

### Security
- Images encrypted at rest (Supabase)
- No image retention > 30 days (GDPR)
- Secure payment flow (Paddle handles PCI)
- Anonymous sessions: no PII stored

### Scalability (MVP)
- Target: 1000 daily active users
- Concurrent sessions: 100
- Storage: ~10GB/month (images + audio)

---

## 7. Legal Requirements

### Mandatory Disclaimers

**Footer (all pages):**
> "This experience is for entertainment purposes only."

**Terms of Service:**
> "These readings are generated by an AI-based digital advisor and are intended solely for entertainment and introspective purposes. They are not professional advice."

**Before Session:**
> "Remember, Baba Mara speaks from the symbols in your cup. Her words are for reflection, not prediction."

### Data Handling
- Images: Deleted after 30 days
- Audio: Stored with reading for user history
- Payment data: Handled entirely by Paddle
- GDPR: Right to deletion honored within 72 hours

---

## 8. Localization

### Supported Locales

| Locale | Domain | Primary Market |
|--------|--------|----------------|
| tr | fal.baba-mara.com | Turkey |
| en | mysticcup.baba-mara.com | US/UK/Global |
| sr | baba-mara.com | Serbia/Balkans |

### Content to Localize
- UI strings (existing)
- Landing page copy
- Voice prompts
- AI reading output
- Legal disclaimers
- Payment descriptions

### Voice Personas (TTS)
- **Turkish:** Female, warm, elder tone
- **English:** Female, mystical, slight accent
- **Serbian:** Female, grandmother warmth

---

## 9. Success Criteria (MVP Launch)

### Must Have for Launch
- [ ] Full coffee cup reading flow works end-to-end
- [ ] Payments process successfully via Paddle
- [ ] Audio plays without interruption
- [ ] All 3 locales functional
- [ ] Error states handled gracefully
- [ ] Legal disclaimers displayed

### Nice to Have
- [ ] PWA installable
- [ ] Reading history viewable
- [ ] Account persistence via magic link

### Launch Blockers
- AI failure rate > 10%
- Payment failures > 2%
- Audio latency > 30 seconds
- Critical security vulnerabilities

---

## 10. Appendix

### A. Competitor Analysis

| Product | Strength | Weakness | Our Advantage |
|---------|----------|----------|---------------|
| Faladdin (TR) | Market leader | Text-only, no voice | Voice-first ritual |
| Pattern | Beautiful UI | Generic readings | Coffee-specific |
| Kasamba | Live psychics | Expensive | Affordable AI |

### B. Glossary

- **Fal:** Turkish word for fortune telling
- **Fincan:** Coffee cup
- **Kahve falı:** Coffee cup fortune reading
- **TTS:** Text-to-Speech
- **PWA:** Progressive Web App

### C. References

- [Paddle Documentation](https://developer.paddle.com/)
- [Supabase Documentation](https://supabase.com/docs)
- [Claude Vision API](https://docs.anthropic.com/claude/docs/vision)
- [OpenAI TTS](https://platform.openai.com/docs/guides/text-to-speech)
