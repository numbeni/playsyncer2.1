---
name: Phase 1 Inventory Schema
description: Key decisions for accounts, slots, customers, history tables and the deep hydration pattern
---

# Phase 1 Inventory Schema Decisions

## Rule
`accounts` → `account_slots` → `slot_customers` → `account_histories`. Foreign keys cascade on delete. `account_number` is sequential per game, managed at application layer (not a DB sequence), so it's an integer not auto-generated.

**Why:** Each game resets account numbers from 1. A DB sequence would be global, not per-game. Application layer increments by querying `MAX(account_number) WHERE game_id = ?` before insert.

## Composite index
`account_slots`: index on `[account_id, slot_type, platform]` — used for capacity availability queries in Phase 2.

## One active customer per slot
`slot_customers.is_active` is enforced at the application layer (not a DB unique partial index) because:
- Partial unique indexes aren't ergonomic in Drizzle-kit push mode
- Phase 2 inline operations will manage transitions atomically anyway

**How to apply:** Before inserting a new active customer, set the previous `is_active = false` for that slotId.

## Deep hydration pattern
`hydrateAccount()` in `accounts.ts` route:
1. Fetch all slots for account
2. Batch-fetch all customers with `inArray(slotId, slotIds)` — single round-trip
3. Group customers client-side by slotId
4. Fetch histories separately
5. `Promise.all()` hydrates all accounts in a game in parallel

## Persian utils
`lib/persian.ts` in play-syncer contains: `toPersianDigits`, `toJalaali`, `formatPersianDate`, `formatPersianTime` — pure TS, no external library.

## Frontend route order
In App.tsx, `/games/:id/accounts` MUST be declared before `/games/:id` — wouter matches top-down and the more specific route must win.
