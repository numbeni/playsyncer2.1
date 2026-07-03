---
name: DB Migration Strategy
description: How to handle drizzle-kit push when interactive TTY is needed
---

## Problem

`pnpm --filter @workspace/db run push-force` fails in non-TTY environments (Replit bash shell)
with "Interactive prompts require a TTY terminal" when there are column conflicts (e.g., renames).

## Solution: Drop-then-Push Pattern

1. Write a tsx script in `scripts/src/_drop.ts` that imports `{ db, pool }` from `@workspace/db`
   and drops all affected tables + enum types using `db.execute(sql.raw(...))`.
2. Run it: `pnpm --filter @workspace/scripts exec tsx scripts/src/_drop.ts`
3. Then run: `pnpm --filter @workspace/db run push` (no `--force` needed on empty DB)
4. Remove the temp script.

## Dependency Requirements for scripts package

For tsx scripts that use drizzle-orm directly (e.g., `sql.raw`), add to scripts/package.json:
```json
"dependencies": { "@workspace/db": "workspace:*", "drizzle-orm": "catalog:" }
```

**Why:** pnpm strict mode prevents importing packages not explicitly listed, even transitive deps.
