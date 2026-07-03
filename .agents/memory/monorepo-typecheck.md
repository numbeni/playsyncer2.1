---
name: Monorepo typecheck order
description: Correct command to run for a clean typecheck in this pnpm workspace, and why per-package tsc gives false positives.
---

Run typecheck from the repo root: `pnpm run typecheck`. This runs `tsc --build` across the shared libs first (generating their `dist/*.d.ts`), then runs each artifact's `typecheck` script.

**Why:** Running `pnpm --filter <artifact> run typecheck` directly (skipping the root script) invokes `tsc -p tsconfig.json --noEmit` without first building referenced project libs (e.g. `@workspace/api-client-react`). If those libs' `dist/` output is stale or missing, TypeScript reports `TS6305: Output file ... has not been built from source file ...` for every import from that lib — a false positive caused by build order, not a real type error.

**How to apply:** Whenever validating a frontend/artifact change, always run the root `pnpm run typecheck` (or explicitly run `pnpm run typecheck:libs` first) before concluding there are real type errors. Don't chase TS6305 errors by editing source — they mean "rebuild the lib," not "fix the code."
