# Baba Mara AI - Risks & Trade-offs Analysis

**Version:** 2.0
**Date:** 2026-01-29
**Status:** Pre-Implementation Analysis

---

## 1. Technical Trade-offs

### 1.1 Backend: Supabase vs Firebase

| Factor | Supabase (Chosen) | Firebase (PRD Suggested) |
|--------|-------------------|--------------------------|
| **Migration effort** | None (existing) | 2-3 weeks rewrite |
| **Auth system** | Fully integrated | Requires rebuild |
| **Database** | PostgreSQL (powerful) | Firestore (NoSQL) |
| **Storage** | Integrated | Requires setup |
| **Real-time** | Built-in | Built-in |
| **Cost** | Free tier generous | Free tier limited |
| **Lock-in** | Lower (standard SQL) | Higher (proprietary) |

**Decision:** Keep Supabase
**Rationale:** The existing integration is production-ready. Migrating would delay MVP by weeks with no meaningful benefit.

---

### 1.2 Voice: Pre-generated vs Real-time (LiveKit)

| Factor | Pre-generated (Chosen) | LiveKit Real-time |
|--------|------------------------|-------------------|
| **Complexity** | Low | High |
| **Cost** | ~$0.02/reading | ~$0.50+/reading |
| **Latency** | Higher (15s startup) | Lower (3s startup) |
| **Interactivity** | None (monologue) | Full (conversation) |
| **Reliability** | Higher | WebRTC issues |
| **User experience** | Static reading | Interactive Q&A |

**Decision:** Pre-generated audio for MVP
**Rationale:** MVP doesn't require interactivity. User listens to reading, doesn't respond. LiveKit adds significant complexity without MVP value.

**Post-MVP:** Consider LiveKit for "Ask Baba Mara" follow-up questions.

---

### 1.3 TTS: OpenAI vs ElevenLabs

| Factor | OpenAI TTS (Chosen) | ElevenLabs |
|--------|---------------------|------------|
| **Cost** | $0.015/1k chars | $0.30/1k chars |
| **Quality** | Good | Excellent |
| **Latency** | Streaming support | Streaming support |
| **Voice options** | 6 voices | Custom cloning |
| **5-min reading cost** | ~$0.15 | ~$3.00 |

**Decision:** OpenAI TTS default, ElevenLabs optional
**Rationale:** 20x cost difference. OpenAI quality is sufficient for MVP. ElevenLabs can be A/B tested later.

---

### 1.4 Payments: Paddle vs Payten

| Factor | Paddle (Chosen) | Payten (Existing) |
|--------|-----------------|-------------------|
| **Merchant of Record** | Yes | No |
| **Tax handling** | Automatic | Manual |
| **Global coverage** | Excellent | Regional (SE Europe) |
| **Subscription mgmt** | Built-in | Custom build |
| **Fees** | ~10% | ~3-5% |
| **Integration effort** | New integration | Existing |

**Decision:** Migrate to Paddle
**Rationale:** MoR status is critical for international micro-transactions. Paddle handles VAT, invoicing, refunds automatically. The fee difference is worth the reduced operational burden.

---

### 1.5 Anonymous Auth: Full vs Limited

| Factor | Full Anonymous | Limited Anonymous |
|--------|----------------|-------------------|
| **Friction** | Zero | Minimal |
| **Abuse risk** | Higher | Lower |
| **Credit tracking** | Session-based | Requires email |
| **Account recovery** | Not possible | Possible |
| **Conversion path** | Magic link upgrade | Built-in |

**Decision:** Anonymous start + optional magic link
**Rationale:** Minimize friction for first reading. Users can upgrade to persist history. Rate limiting prevents abuse.

---

## 2. Risk Assessment

### 2.1 Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| **Camera API fails on some devices** | Medium | High | File upload fallback always available |
| **Claude API latency spikes** | Low | High | 30s timeout + auto-refund + queuing |
| **TTS audio quality complaints** | Medium | Medium | ElevenLabs upgrade path ready |
| **Supabase outage** | Low | Critical | Maintenance mode, status page |
| **Paddle webhook failures** | Low | High | Idempotent handlers, manual recovery |
| **Image storage costs** | Low | Medium | 30-day retention, compression |

### 2.2 Business Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| **Low payment conversion** | Medium | High | A/B test pricing, add free trial |
| **High refund rate** | Low | Medium | Improve AI quality, clear expectations |
| **Competition (Faladdin)** | High | Medium | Voice differentiation, better UX |
| **Legal issues (fortune telling)** | Low | High | Clear entertainment disclaimers |
| **Abuse (bot traffic)** | Medium | Medium | Rate limiting, anonymous session limits |

### 2.3 User Experience Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| **15s latency feels too long** | Medium | High | Progress animation, expectation setting |
| **Photo requirements too strict** | Medium | Medium | Better guidance, relaxed validation |
| **Audio playback issues** | Low | High | Multiple format support, download option |
| **Mobile browser limitations** | Medium | Medium | PWA install prompt, fallbacks |

---

## 3. Critical Dependencies

### 3.1 External Service Dependencies

```
┌─────────────────────────────────────────────────────────────────────┐
│                   DEPENDENCY CHAIN                                   │
└─────────────────────────────────────────────────────────────────────┘

[User Request]
      │
      ▼
[Vercel] ──────── If down: Full outage
      │
      ├───▶ [Supabase] ──── If down: Auth/DB fails
      │           │
      │           └──▶ [Storage] ── If down: No images
      │
      ├───▶ [Claude] ───── If down: No readings (refund)
      │
      ├───▶ [OpenAI TTS] ── If down: No audio (refund)
      │
      └───▶ [Paddle] ───── If down: No payments (free mode)
```

### 3.2 Fallback Strategies

| Service | Fallback | Recovery Time |
|---------|----------|---------------|
| Claude API | OpenAI GPT-4 Vision | Automatic |
| OpenAI TTS | ElevenLabs | Automatic |
| Supabase | Maintenance mode | Manual |
| Paddle | Free readings mode | Manual |

---

## 4. Performance Trade-offs

### 4.1 Image Processing

**Option A: Client-side compression (Chosen)**
- Pros: Faster uploads, less bandwidth
- Cons: Processing time on device, quality loss
- Decision: Compress to 2048px max, 80% quality

**Option B: Server-side processing**
- Pros: Consistent quality
- Cons: Upload time, server cost

### 4.2 Audio Delivery

**Option A: Pre-generated full audio (Chosen)**
- Pros: Simple, reliable, cacheable
- Cons: 15s initial wait

**Option B: Streaming generation**
- Pros: Lower initial latency
- Cons: Complex, buffering issues

---

## 5. Security Trade-offs

### 5.1 Anonymous Sessions

**Risk:** Abuse through unlimited anonymous accounts
**Mitigation:**
- Rate limit: 1 reading per IP per 24h for anonymous
- Device fingerprinting for repeat detection
- Require payment after first free experience

### 5.2 Image Privacy

**Risk:** Sensitive data in cup images (background, reflections)
**Mitigation:**
- Auto-delete after 30 days
- No image sharing or public access
- GDPR-compliant deletion on request

### 5.3 Payment Data

**Risk:** PCI compliance burden
**Mitigation:**
- Paddle handles all payment data
- No card numbers touch our servers
- Webhook signatures verified

---

## 6. Cost Projections

### 6.1 Per-Reading Cost

| Component | Cost | Notes |
|-----------|------|-------|
| Claude Vision | $0.01 | 2 images |
| Claude Narrative | $0.02 | ~1000 tokens |
| OpenAI TTS | $0.15 | ~10k chars |
| Supabase Storage | $0.001 | 2 images + audio |
| **Total** | **~$0.18** | Per reading |

### 6.2 Break-even Analysis

| Pricing | Revenue | Cost | Margin |
|---------|---------|------|--------|
| $1.99 single | $1.79* | $0.18 | $1.61 (90%) |
| $9.99 subscription | $0.83/reading* | $0.18 | $0.65 (78%) |

*After Paddle 10% fee

### 6.3 Monthly Infrastructure

| Service | Free Tier | Est. Monthly (1000 DAU) |
|---------|-----------|-------------------------|
| Vercel | 100GB BW | $0 (within tier) |
| Supabase | 500MB DB | $25 (Pro plan) |
| Claude | N/A | ~$600 (3000 readings) |
| OpenAI TTS | N/A | ~$450 (3000 readings) |
| **Total** | - | **~$1,075/month** |

---

## 7. Known Limitations (MVP)

### 7.1 Accepted Limitations

| Limitation | Reason | Post-MVP Plan |
|------------|--------|---------------|
| No real-time conversation | Complexity | Add LiveKit |
| No tarot readings | Focus on core | Add as new flow |
| No video avatar | Cost/complexity | Heygen integration |
| No offline mode | Requires AI | Not planned |
| No push notifications | Not critical | PWA notifications |
| No social sharing | Privacy concerns | Consider carefully |

### 7.2 Technical Debt

| Item | Impact | Plan |
|------|--------|------|
| Payten code removal | Cleanup | Remove after Paddle verified |
| LiveKit code unused | Maintenance | Keep for post-MVP |
| Legacy auth flows | Confusion | Deprecate old flows |

---

## 8. Decision Log

| Date | Decision | Rationale | Reversible? |
|------|----------|-----------|-------------|
| 2026-01-29 | Keep Supabase | Existing integration | Hard |
| 2026-01-29 | Pre-generated audio | Simplicity | Easy |
| 2026-01-29 | OpenAI TTS default | Cost | Easy |
| 2026-01-29 | Migrate to Paddle | MoR benefits | Medium |
| 2026-01-29 | Anonymous + magic link | Low friction | Easy |
| 2026-01-29 | 30-day image retention | GDPR compliance | Easy |

---

## 9. Open Questions

### 9.1 Requires Product Decision
- [ ] Free trial: 1 free reading for new users?
- [ ] Pricing: $1.99 or $2.99 per reading?
- [ ] Subscription: 12 readings/month or unlimited?

### 9.2 Requires Technical Investigation
- [ ] Camera API compatibility with older iOS versions
- [ ] Claude Vision accuracy on low-quality images
- [ ] Paddle checkout experience on mobile

### 9.3 Requires Legal Review
- [ ] Entertainment disclaimer wording per locale
- [ ] GDPR compliance for anonymous users
- [ ] Terms of Service updates for AI disclosure

---

## 10. Recommendations

### Must Do Before Launch
1. **Rate limiting** - Prevent abuse
2. **Auto-refund** - Critical for trust
3. **Error monitoring** - Catch issues fast
4. **Legal disclaimers** - Compliance

### Should Do Before Launch
1. **A/B test pricing** - Optimize conversion
2. **PWA manifest** - Better mobile experience
3. **Smoke tests** - Automated sanity checks

### Nice to Have
1. **ElevenLabs option** - Premium voice quality
2. **Reading sharing** - Growth mechanic
3. **Referral system** - User acquisition
