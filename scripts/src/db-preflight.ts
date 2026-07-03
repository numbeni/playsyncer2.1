/**
 * PlaySyncer — DB Preflight Safety Checks
 *
 * Read-only diagnostic script that MUST pass before any schema push to a
 * database that already has data. Safe to run on any environment.
 *
 * Run: pnpm --filter @workspace/scripts run db-preflight
 *
 * Exits 0 if all checks pass.
 * Exits 1 with a descriptive report if any check fails.
 */

import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL is not set. Cannot run preflight.");
  console.error("   Set DATABASE_URL to your PostgreSQL connection string.");
  process.exit(1);
}

interface PrefightResult {
  name: string;
  passed: boolean;
  message: string;
  rows?: Record<string, unknown>[];
}

async function tableExists(tableName: string): Promise<boolean> {
  const r = await db.execute(
    sql`SELECT EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = ${tableName}
    ) AS exists`,
  );
  return (r.rows[0] as { exists: boolean }).exists;
}

// ── Check 1: Schema existence ─────────────────────────────────────────────────

async function checkSchemaExists(): Promise<PrefightResult> {
  const required = [
    "games",
    "admins",
    "accounts",
    "account_slots",
    "slot_customers",
    "account_histories",
    "activity_logs",
  ];
  const missing: string[] = [];
  for (const t of required) {
    if (!(await tableExists(t))) missing.push(t);
  }

  if (missing.length === required.length) {
    return {
      name: "Schema existence",
      passed: false,
      message: `Database is empty — schema has never been pushed. Run: pnpm --filter @workspace/db push`,
    };
  }
  if (missing.length > 0) {
    return {
      name: "Schema existence",
      passed: false,
      message: `Missing tables: ${missing.join(", ")}. Run schema push to add them.`,
    };
  }
  return {
    name: "Schema existence",
    passed: true,
    message: `All ${required.length} required tables exist.`,
  };
}

// ── Check 2: Duplicate inventoryNumber within same game ───────────────────────

async function checkDuplicateInventoryNumbers(): Promise<PrefightResult> {
  if (!(await tableExists("accounts"))) {
    return {
      name: "Duplicate inventoryNumber",
      passed: true,
      message: "Table 'accounts' does not exist — skipping (safe before schema push).",
    };
  }

  const result = await db.execute(
    sql`SELECT game_id, inventory_number, COUNT(*) AS n
        FROM accounts
        GROUP BY game_id, inventory_number
        HAVING COUNT(*) > 1
        ORDER BY game_id, inventory_number`,
  );

  if (result.rows.length > 0) {
    return {
      name: "Duplicate inventoryNumber",
      passed: false,
      message: `${result.rows.length} duplicate (game_id, inventory_number) pairs found. Resolve before pushing the unique index.`,
      rows: result.rows as Record<string, unknown>[],
    };
  }

  return {
    name: "Duplicate inventoryNumber",
    passed: true,
    message: "No duplicate (game_id, inventory_number) pairs.",
  };
}

// ── Check 3: slot_customers status nullability ────────────────────────────────

async function checkSlotCustomerStatus(): Promise<PrefightResult> {
  if (!(await tableExists("slot_customers"))) {
    return {
      name: "slot_customers.status nullability",
      passed: true,
      message: "Table 'slot_customers' does not exist — skipping (safe before schema push).",
    };
  }

  // Check if status column exists at all
  const colCheck = await db.execute(
    sql`SELECT COUNT(*) AS n
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'slot_customers'
          AND column_name = 'status'`,
  );
  const colExists = Number((colCheck.rows[0] as { n: string }).n) > 0;

  if (!colExists) {
    return {
      name: "slot_customers.status nullability",
      passed: false,
      message: "Column 'slot_customers.status' does not exist. Schema push required to add the status enum column.",
    };
  }

  // Check for NULL status values (incompatible with new NOT NULL constraint)
  const result = await db.execute(
    sql`SELECT COUNT(*) AS n FROM slot_customers WHERE status IS NULL`,
  );
  const nullCount = Number((result.rows[0] as { n: string }).n);

  if (nullCount > 0) {
    return {
      name: "slot_customers.status nullability",
      passed: false,
      message: `${nullCount} slot_customers rows have NULL status. Back-fill status before pushing the NOT NULL constraint.`,
    };
  }

  return {
    name: "slot_customers.status nullability",
    passed: true,
    message: "All slot_customers rows have a non-null status.",
  };
}

// ── Check 4: slot_customers.updated_at nullability ───────────────────────────

async function checkSlotCustomerUpdatedAt(): Promise<PrefightResult> {
  if (!(await tableExists("slot_customers"))) {
    return {
      name: "slot_customers.updated_at presence",
      passed: true,
      message: "Table 'slot_customers' does not exist — skipping (safe before schema push).",
    };
  }

  const colCheck = await db.execute(
    sql`SELECT COUNT(*) AS n
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'slot_customers'
          AND column_name = 'updated_at'`,
  );
  const hasCol = Number((colCheck.rows[0] as { n: string }).n) > 0;

  if (!hasCol) {
    // Column doesn't exist yet — schema push will add it with a default, fine
    return {
      name: "slot_customers.updated_at presence",
      passed: true,
      message: "Column 'slot_customers.updated_at' not yet present — schema push will add it with a default.",
    };
  }

  const nullCheck = await db.execute(
    sql`SELECT COUNT(*) AS n FROM slot_customers WHERE updated_at IS NULL`,
  );
  const nullCount = Number((nullCheck.rows[0] as { n: string }).n);

  if (nullCount > 0) {
    return {
      name: "slot_customers.updated_at presence",
      passed: false,
      message: `${nullCount} slot_customers rows have NULL updated_at. Back-fill before schema push: UPDATE slot_customers SET updated_at = created_at WHERE updated_at IS NULL`,
    };
  }

  return {
    name: "slot_customers.updated_at presence",
    passed: true,
    message: "All slot_customers rows have a non-null updated_at.",
  };
}

// ── Row counts (informational) ────────────────────────────────────────────────

async function reportRowCounts(): Promise<void> {
  const tables = [
    "games",
    "admins",
    "accounts",
    "account_slots",
    "slot_customers",
    "account_histories",
    "activity_logs",
  ];
  console.log("\n📊 Row counts:");
  for (const t of tables) {
    try {
      const r = await db.execute(sql`SELECT COUNT(*) AS n FROM ${sql.raw(t)}`);
      const n = (r.rows[0] as { n: string }).n;
      console.log(`   ${t}: ${n}`);
    } catch {
      console.log(`   ${t}: (table missing)`);
    }
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log("🔍 PlaySyncer — DB Preflight Safety Checks\n");

  const checks = [
    await checkSchemaExists(),
    await checkDuplicateInventoryNumbers(),
    await checkSlotCustomerStatus(),
    await checkSlotCustomerUpdatedAt(),
  ];

  let allPassed = true;
  for (const c of checks) {
    const icon = c.passed ? "✅" : "❌";
    console.log(`${icon} ${c.name}: ${c.message}`);
    if (c.rows?.length) {
      console.log("   Affected rows:", JSON.stringify(c.rows, null, 2));
    }
    if (!c.passed) allPassed = false;
  }

  await reportRowCounts();

  if (allPassed) {
    console.log("\n✅ All preflight checks passed. Schema push is safe to proceed.");
    process.exit(0);
  } else {
    console.log("\n❌ Preflight failed. Resolve the issues above before pushing schema.");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("❌ Preflight error:", err);
  process.exit(1);
});
