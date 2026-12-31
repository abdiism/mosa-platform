# MOSA — One Multicultural Marketplace Platform

One brand, one responsive website, six interconnected marketplaces, and four discovery layers — built with **strict modular isolation** across themes, UI primitives, pages, and security-first backend services.

## Architecture & Strict Separation of Concerns

```text
mosa-platform/
├── shared/                      # Pure TypeScript contracts & bilingual catalog metadata (zero UI/DB side effects)
│   ├── contracts/               # Marketplace, Auth, Ads, Booking, API envelope types
│   └── catalog/                 # 6 Marketplaces (240+ subcategories), 12 RUDN launch targets, 10 intentions, 16 communities, 3 hubs
│
├── backend/                     # Security-first Node + TypeScript + SQLite (node:sqlite) API
│   └── src/
│       ├── config/env.ts        # Validated runtime config & CORS allowlist
│       ├── security/            # Isolated security layer (scrypt, CSP/headers, CSRF, rate-limit, Zod/URL sanitization, RBAC, audit logs)
│       ├── db/                  # Parameterized SQLite connection, schema, and idempotent bilingual seed
│       └── modules/             # Strictly isolated domains: auth, listings, bookings, reviews, saved, ads, seller, admin
│
├── frontend/                    # React + Vite + TypeScript client
│   └── src/
│       ├── themes/              # 100% isolated theme system (tokens.css, light-dark.tsx, palettes/<slug>.theme.ts)
│       ├── i18n/                # Isolated EN / RU dictionaries & context
│       ├── ui/                  # Pure reusable UI primitives (Button, Badge, Card, Modal, Input, Select, CommandPalette, Toast)
│       ├── layouts/             # Structural app shell (TopBar, SidebarNav, SponsoredAdRail, PlatformShell)
│       ├── services/            # CSRF-aware typed API client
│       ├── modules/             # Shared feature widgets (AuthModal, ListingCard, ListingDetailModal, FilterBar, AdvertiseModal)
│       ├── pages/               # Every page in its own isolated folder with dedicated CSS & config
│       │   ├── home/
│       │   ├── marketplaces/    # _shared scaffold + isolated beauty/, food/, shop/, services/, events/, living/
│       │   ├── community/       # 16 cultural community storefronts
│       │   ├── location/        # /rudn, /belyaevo, /moscow hubs
│       │   ├── intentions/      # 10 "What do you want to do today?" cross-marketplace planners
│       │   ├── all-listings/
│       │   ├── saved/
│       │   ├── seller-dashboard/
│       │   ├── admin-dashboard/
│       │   └── advertise/
│       └── router/              # Clean route-registry.ts + AppRouter.tsx
│
└── tests/                       # Vitest + Supertest security & marketplace API integration tests
```

### How to Safely Change or Add Features Without Side Effects
- **Change a marketplace's colors/accents**: Edit only `frontend/src/themes/palettes/<slug>.theme.ts`.
- **Change a marketplace's filters/chips/layout**: Edit only `frontend/src/pages/marketplaces/<slug>/`.
- **Change UI buttons, modals, or inputs**: Edit only `frontend/src/ui/`.
- **Add a new page**: Create a folder under `frontend/src/pages/<new-page>/` and register one route in `frontend/src/router/route-registry.ts` + `AppRouter.tsx`.
- **Modify backend security rules**: Edit `backend/src/security/` without touching domain business logic.

## Security Highlights
- **Passwords**: Salted `crypto.scrypt` (`N=16384`, `keylen=64`) verified via `crypto.timingSafeEqual`.
- **Sessions**: `HttpOnly`, `SameSite=Lax` cookie (`mosa_sid`) storing only SHA-256 token hashes in SQLite.
- **CSRF & Origin Guard**: Double-submit `mosa_csrf` cookie + `x-csrf-token` header verified with timing-safe equality, plus strict `Origin` / `Referer` allowlist checks.
- **Input & URL Sanitization**: Strict Zod schemas reject `javascript:`, `data:`, `vbscript:`, and protocol-relative URLs in ads/slots; SQLite queries strictly use `?` bindings.
- **Headers & Rate Limiting**: CSP (`object-src 'none'`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `nosniff`, sliding-window rate limits with `Retry-After`, RBAC + IDOR ownership enforcement, and persistent `audit_logs`.

## Running Locally

```bash
npm install
npm run dev          # Starts backend (port 4000) + frontend (port 5173)
npm run typecheck    # Typechecks backend + frontend + shared
npm run build        # Builds backend + frontend production bundle
npm test             # Runs security & marketplace API tests
```
