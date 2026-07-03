---
name: Phase 1.5 Domain Architecture
description: Repository/Service/Validator layers, concurrent multi-owner slot model, batch hydration pattern
---

## Layer Structure

- `artifacts/api-server/src/repositories/` — pure Drizzle DB ops, no business logic
- `artifacts/api-server/src/services/` — domain rules, state machines, batch hydration
- `artifacts/api-server/src/validators/inventoryValidators.ts` — Zod schemas, Iranian phone regex

## Concurrent Multi-Owner Model

A Z3 slot CAN have multiple rows with `status = 'ACTIVE'` in slot_customers simultaneously.
No unique partial index on (slot_id, status='ACTIVE') — this is intentional.

API response shape for slots:
- `activeCustomers[]` — all ACTIVE (new canonical field)
- `activeCustomer` — first ACTIVE (backward-compat alias for current UI)
- `activeCustomersDisplay` — phone numbers joined with " & "
- `historicalCustomers[]` — all non-ACTIVE (INACTIVE/REFUNDED/TRANSFERRED/CANCELLED)

## Batch Hydration (AccountService)

`getHydratedAccountsByGame(gameId)` = exactly 5 DB queries regardless of account count.
`getHydratedSlot(slotId)` = 2 DB queries (slot + customers) — used by slot CRUD routes to return the full hydrated AccountSlot shape required by OpenAPI.
Queries 3-5 in the list flow (slots, customers, histories) run in parallel via Promise.all.

## Backward Compat

`account.accountNumber` = alias for `account.inventoryNumber` (DB column: `inventory_number`).
Both fields are present in API response — UI uses `accountNumber`, new code should prefer `inventoryNumber`.

Frontend type inference: do NOT use `ReturnType<typeof useGetGameAccounts>["data"]` — TypeScript 5.9 does not apply generic defaults in ReturnType, resulting in `{}`. Import `GameAccountsResponse` directly from `@workspace/api-client-react` instead.

## SlotService State Transitions

Valid: available→reserved|disabled, reserved→sold|disabled, sold→available|disabled, disabled→available
reserved→available requires explicit `slotService.releaseSlot()` call, not `transitionStatus()`.

**Why:** Prevents accidental release of reserved slots — must be deliberate operation.

## Slot CRUD Route Pattern

Slot mutation routes (POST slot, PATCH slot status, POST release) must return the HYDRATED AccountSlot shape (with customers arrays), NOT the raw DB row from the repository. Use `accountService.getHydratedSlot(slotId)` after the mutation.

**Why:** OpenAPI contract declares AccountSlot with activeCustomers/historicalCustomers. Raw DB rows from accountSlotsTable only have status/slotType/platform — missing the customer sub-arrays. Returning raw rows breaks the contract.

## Schema Conventions

- Account status enum (account_status): lowercase — `available`, `sold`, `disabled`
- Slot status enum (slot_status): lowercase — `available`, `reserved`, `sold`, `disabled`
- Ownership status (ownership_status): UPPERCASE — `ACTIVE`, `INACTIVE`, `REFUNDED`, `TRANSFERRED`, `CANCELLED`
- Domain identifiers (slot_type, platform, platform_type): UPPERCASE — `Z2`, `Z3`, `PS4`, `PS5`, `PS5_ONLY`, `PS4_PS5`

Seed script's local `Status` type must NOT include `"reserved"` for AccountDef.status — account_status enum does not have "reserved" (that's a slot-only status).
