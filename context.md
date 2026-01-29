# Baba Mara AI - Project Context

**Last Updated:** 2026-01-29
**Phase:** MVP Planning Complete
**Status:** Ready for Implementation

---

## Current State Summary

### What Exists (Pre-MVP)
The codebase has substantial infrastructure from Phase 1-8 development:

- **Authentication**: Supabase Auth with email/password, Google OAuth, guest mode
- **Database**: PostgreSQL with users, readings, transactions, subscriptions tables
- **i18n**: next-intl with en/tr/sr locales
- **Payments**: Payten integration (to be replaced with Paddle)
- **Voice**: LiveKit integration (to be simplified for MVP)
- **AI**: Claude integration with OpenAI fallback
- **TTS**: OpenAI TTS with ElevenLabs option
- **Admin**: Basic admin panel

### What's Planned (MVP v2.0)
New coffee cup reading flow:

1. **Photo Capture**: Camera API with guided overlay
2. **Wish Ritual**: Voice-guided second photo
3. **AI Vision**: Claude analyzes cup images
4. **Voice Reading**: Pre-generated 5-minute audio
5. **Paddle Payments**: Replace Payten

---

## Key Architectural Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Backend | Keep Supabase | Existing integration, no migration needed |
| Voice | Pre-generated audio | Simpler than LiveKit, no interactivity needed |
| TTS | OpenAI (default) | 20x cheaper than ElevenLabs |
| Payments | Migrate to Paddle | Merchant of Record benefits |
| Auth | Anonymous + Magic Link | Zero friction, optional persistence |

---

## Documentation Created

```
docs/
├── MVP-PRD.md           # Product requirements (complete)
├── ARCHITECTURE.md      # System architecture (complete)
├── IMPLEMENTATION-PLAN.md   # Step-by-step plan (complete)
└── RISKS-AND-TRADEOFFS.md   # Risk analysis (complete)
```

---

## Implementation Phases

| Phase | Status | Description |
|-------|--------|-------------|
| 0. Foundation | Pending | Schema, Paddle SDK, PWA |
| 1. Auth Enhancement | Pending | Anonymous, magic link |
| 2. Camera Capture | Pending | Photo flow |
| 3. Wish Ritual | Pending | Second photo |
| 4. AI Vision | Pending | Image analysis |
| 5. Audio Generation | Pending | TTS + playback |
| 6. Paddle Payments | Pending | Payment migration |
| 7. E2E Flow | Pending | Integration |
| 8. Polish | Pending | Testing, launch |

---

## Open TODOs

### Immediate (Before Implementation)
- [ ] Set up Paddle account and get API keys
- [ ] Create Paddle products (single, subscription, top-up)
- [ ] Generate voice prompt audio files (3 locales)
- [ ] Update Supabase schema for new readings table

### Technical Debt
- [ ] Remove Payten integration after Paddle verified
- [ ] Simplify LiveKit code (keep for post-MVP)
- [ ] Update legacy auth flows

### Questions for Aleksandar
- [ ] Confirm $1.99 single reading price
- [ ] Confirm 12 readings/month for subscription
- [ ] Approve anonymous + magic link auth approach
- [ ] Review legal disclaimers

---

## Environment Variables Needed

```bash
# New for MVP
PADDLE_API_KEY=
PADDLE_WEBHOOK_SECRET=
NEXT_PUBLIC_PADDLE_CLIENT_TOKEN=
NEXT_PUBLIC_PADDLE_ENVIRONMENT=sandbox
PADDLE_PRODUCT_SINGLE_READING=
PADDLE_PRODUCT_SUBSCRIPTION=
PADDLE_PRODUCT_TOPUP=
```

---

## Branch Information

- **Development Branch:** `claude/mvp-web-app-design-Cy3JE`
- **Target:** Main branch (after review)
- **Last Commit:** Documentation and MVP planning

---

## Next Steps

1. Review documentation with Aleksandar
2. Set up Paddle account
3. Begin Phase 0: Foundation
4. Iterate through implementation phases

---

*This file is updated every 3-5 development iterations or when significant architectural changes occur.*
