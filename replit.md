# PlaySyncer

A centralized PlayStation account inventory management web application for Persian-speaking admins, with full RTL support and PlayStation-branded dark UI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm --filter @workspace/play-syncer run dev` — run the frontend (served at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AUTH_BYPASS=true` — set in development to skip auth and inject SUPER_ADMIN session

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (artifacts/api-server)
- Frontend: React + Vite + TailwindCSS (artifacts/play-syncer)
- DB: PostgreSQL + Drizzle ORM (lib/db)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec at lib/api-spec/openapi.yaml)
- Build: esbuild (CJS bundle)
- Font: Vazirmatn (Persian RTL)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth
- `lib/db/src/schema/` — Drizzle table definitions (admin, game, activityLog, otpCode, account, accountSlot, slotCustomer, accountHistory)
- `artifacts/api-server/src/repositories/` — Pure DB access layer (GameRepository, AccountRepository, AccountSlotRepository, SlotCustomerRepository, AccountHistoryRepository)
- `artifacts/api-server/src/services/` — Domain business logic (AccountService, SlotService, CustomerService, GameService)
- `artifacts/api-server/src/validators/inventoryValidators.ts` — Zod schemas for inventory domain
- `artifacts/api-server/src/routes/` — Thin Express route handlers
- `artifacts/play-syncer/src/` — React frontend (pages, layout shell, components)
- `docs/INVENTORY_CORE.md` — Schema design + contracts for upcoming modules (Orders, WooCommerce, Tickets)
- `scripts/src/seed.ts` — Phase 1.5 seed (54 accounts, concurrent multi-owner model)

## Architecture decisions

- **Drizzle ORM over Prisma**: Workspace already scaffolded with Drizzle; lighter weight, better TypeScript inference, and push-based migrations work well for iterative dev.
- **AUTH_BYPASS flag**: When `AUTH_BYPASS=true`, the admin route injects the seeded SUPER_ADMIN profile directly. Disabling this flag later restores full session-based auth without any code changes.
- **Persian date conversion**: Jalaali calendar conversion is implemented as a pure TypeScript utility in the dashboard route — no external library dependency needed for Phase 1.
- **Seeded password hash**: Development seed uses a SHA-256 placeholder hash (AUTH_BYPASS=true means it's never validated in dev). Replace with proper bcrypt in production before disabling AUTH_BYPASS.
- **OpenAPI-first**: All API contracts defined in openapi.yaml before any implementation — React Query hooks and Zod schemas are always generated, never hand-written.

## Product

- Dashboard with real-time stats (total games, active games, admin count, recent activity) and Persian Shamsi date
- Game catalog grid with responsive layout (1/2/4 columns) — clickable cards with active/inactive status badges
- Admin profile page showing masked profile data
- Activity log timeline
- Right-side RTL sidebar with Persian navigation, light/dark theme toggle persisted to localStorage
- Mobile-responsive with full-screen drawer navigation

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any `openapi.yaml` change, run `pnpm --filter @workspace/api-spec run codegen` before touching frontend or backend code.
- `AUTH_BYPASS=true` is set in the `development` environment; remove or set to `false` for production.
- The db schema uses `pgEnum` for `admin_role` — if you add new enum values, drop and recreate the enum or use ALTER TYPE.
- Seed data seeded admin ID is `'admin-super-001'` — hardcoded in admin route for AUTH_BYPASS lookup.
