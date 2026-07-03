---
name: Seed & Preflight Safety
description: Guards and checks required before schema push or seed execution in PlaySyncer
---

## Destructive Seed Guard

`scripts/src/seed.ts` TRUNCATEs all domain tables. Running it requires:
```
ALLOW_DESTRUCTIVE_SEED=true pnpm --filter @workspace/scripts run seed
```

The guard is at the top of `main()` — checks `process.env.ALLOW_DESTRUCTIVE_SEED !== "true"` and `process.exit(1)` if not set.

**Why:** Prevent accidental truncation of staging/production data.

## DB Preflight Script

`scripts/src/db-preflight.ts` — run before any schema push to a database with existing data:
```
pnpm --filter @workspace/scripts run db-preflight
```

Four read-only checks:
1. All 7 tables exist
2. No duplicate `(game_id, inventory_number)` pairs (would block the unique index)
3. No NULL `slot_customers.status` rows
4. No NULL `slot_customers.updated_at` rows (if column already exists)

Exits 0 on pass, 1 on fail with descriptive messages.

## post-merge.sh

Must use `pnpm --filter @workspace/db push` (not `pnpm --filter db push`).
The wrong filter silently does nothing.

## Schema Push Order

1. Run db-preflight → confirm pass
2. `pnpm --filter @workspace/db push`
3. Confirm row counts via preflight again
4. Only then run seed with guard

## platformType Auto-Compute in Seed

`seedAccounts()` auto-computes `platformType` from slot platforms if not set in `AccountDef`:
- Any PS4 slot → `PS4_PS5`
- All PS5 slots → `PS5_ONLY`

**Why:** platformType is required for new accounts (validator + OpenAPI) but existing rows are nullable in DB.
