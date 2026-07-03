/**
 * PlaySyncer — Phase 1.5 Seed
 * Concurrent Multi-Owner Inventory Model
 *
 * Run: pnpm --filter @workspace/scripts run seed
 */
import { db } from "@workspace/db";
import {
  adminsTable,
  gamesTable,
  accountsTable,
  accountSlotsTable,
  slotCustomersTable,
  accountHistoriesTable,
  activityLogsTable,
} from "@workspace/db";
import { sql } from "drizzle-orm";
import crypto from "crypto";

// ── Helpers ───────────────────────────────────────────────────────────────────

const uuid = () => crypto.randomUUID();

// Sequential Iranian phone number generator (11 digits, starts with 09)
let _phoneSeq = 100_000_000;
const nextPhone = () => `09${_phoneSeq++}`;

let _refSeq = 1000;
const nextRef = (prefix: string) => `#${prefix}-${_refSeq++}`;

async function clearAll() {
  await db.execute(
    sql`TRUNCATE TABLE slot_customers, account_slots, account_histories, accounts, games, activity_logs, admins RESTART IDENTITY CASCADE`,
  );
  console.log("✓ Cleared all tables");
}

// ── Admin ─────────────────────────────────────────────────────────────────────

async function seedAdmin() {
  await db.insert(adminsTable).values({
    id: "admin-super-001",
    email: "admin@playsyncer.ir",
    firstName: "محمد",
    lastName: "مدیری",
    role: "SUPER_ADMIN",
    passwordHash: crypto
      .createHash("sha256")
      .update("playsyncer-dev-pass")
      .digest("hex"),
    isActive: true,
  });
  console.log("✓ Seeded admin");
}

// ── Games ─────────────────────────────────────────────────────────────────────

const GAMES = [
  {
    id: "game-spiderman-2",
    title: "Marvel's Spider-Man 2",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "game-gow-ragnarok",
    title: "God of War Ragnarök",
    isActive: true,
    sortOrder: 2,
  },
  {
    id: "game-gtav",
    title: "Grand Theft Auto V",
    isActive: true,
    sortOrder: 3,
  },
  { id: "game-fc24", title: "EA FC 24", isActive: true, sortOrder: 4 },
  { id: "game-mk1", title: "Mortal Kombat 1", isActive: true, sortOrder: 5 },
];

async function seedGames() {
  await db.insert(gamesTable).values(GAMES);
  console.log("✓ Seeded 5 games");
}

// ── Types ─────────────────────────────────────────────────────────────────────

type Status = "available" | "reserved" | "sold" | "disabled";
type OwnershipSt = "ACTIVE" | "INACTIVE" | "REFUNDED" | "TRANSFERRED" | "CANCELLED";

type CustomerDef = {
  phone?: string;
  ref?: string;
  desc?: string;
  status: OwnershipSt;
};

type SlotDef = {
  slotType: "Z2" | "Z3";
  platform: "PS4" | "PS5";
  status: Status;
  customers?: CustomerDef[];
};

type AccountDef = {
  email: string;
  password: string;
  emailPassword: string;
  onlineId?: string;
  familyEmail?: string;
  backupCodes?: string[];
  notes?: string;
  // Account status only supports these three values; "reserved" is a slot-only status.
  status?: "available" | "sold" | "disabled";
  // platformType is required for new accounts. Auto-computed from slots if omitted:
  // PS4_PS5 when any PS4 slot exists, PS5_ONLY otherwise.
  platformType?: "PS5_ONLY" | "PS4_PS5";
  slots: SlotDef[];
  histories?: { adminName: string; action: string }[];
};

// ── Seed accounts for a game ──────────────────────────────────────────────────

async function seedAccounts(gameId: string, defs: AccountDef[]) {
  for (let i = 0; i < defs.length; i++) {
    const def = defs[i];
    const accountId = uuid();

    // Auto-compute platformType from slot platforms if not explicitly set:
    // PS4_PS5 when any PS4 slot exists, PS5_ONLY when all slots are PS5.
    const platformType: "PS5_ONLY" | "PS4_PS5" =
      def.platformType ??
      (def.slots.some((s) => s.platform === "PS4") ? "PS4_PS5" : "PS5_ONLY");

    await db.insert(accountsTable).values({
      id: accountId,
      gameId,
      inventoryNumber: i + 1,
      email: def.email,
      password: def.password,
      emailPassword: def.emailPassword,
      onlineId: def.onlineId ?? null,
      familyManagementEmail: def.familyEmail ?? null,
      backupCodes: def.backupCodes ?? null,
      notes: def.notes ?? null,
      status: def.status ?? "available",
      platformType,
    });

    for (const h of def.histories ?? []) {
      await db.insert(accountHistoriesTable).values({
        accountId,
        adminName: h.adminName,
        actionDetails: h.action,
      });
    }

    for (const slotDef of def.slots) {
      const slotId = uuid();
      await db.insert(accountSlotsTable).values({
        id: slotId,
        accountId,
        slotType: slotDef.slotType,
        platform: slotDef.platform,
        status: slotDef.status,
      });

      for (const c of slotDef.customers ?? []) {
        await db.insert(slotCustomersTable).values({
          slotId,
          phoneNumber: c.phone ?? nextPhone(),
          orderReference: c.ref ?? nextRef("W"),
          description: c.desc ?? null,
          status: c.status,
        });
      }
    }
  }
}

// ── Spider-Man 2 (10 accounts) ────────────────────────────────────────────────

const spidermanAccounts: AccountDef[] = [
  {
    email: "sm2.acc001@psn.com",
    password: "Sm2P@ss#001",
    emailPassword: "SmEm@il#001",
    onlineId: "SpiderHero_01",
    backupCodes: ["SM2-A1B2", "SM2-C3D4"],
    slots: [
      {
        slotType: "Z3",
        platform: "PS5",
        status: "sold",
        customers: [
          { status: "ACTIVE" },
          { status: "ACTIVE", desc: "خریدار دوم — مشترک Z3" },
          { status: "ACTIVE", desc: "خریدار سوم — مشترک Z3" },
          { status: "REFUNDED", ref: "#W-0001" },
        ],
      },
      {
        slotType: "Z2",
        platform: "PS4",
        status: "sold",
        customers: [{ status: "ACTIVE" }],
      },
    ],
    histories: [{ adminName: "محمد مدیری", action: "اکانت اضافه شد" }],
  },
  {
    email: "sm2.acc002@psn.com",
    password: "Sm2P@ss#002",
    emailPassword: "SmEm@il#002",
    onlineId: "SpiderHero_02",
    slots: [
      {
        slotType: "Z3",
        platform: "PS5",
        status: "sold",
        customers: [
          { status: "ACTIVE" },
          { status: "ACTIVE" },
          { status: "INACTIVE", ref: "#W-0010" },
        ],
      },
      { slotType: "Z2", platform: "PS5", status: "available" },
    ],
  },
  {
    email: "sm2.acc003@psn.com",
    password: "Sm2P@ss#003",
    emailPassword: "SmEm@il#003",
    slots: [
      {
        slotType: "Z3",
        platform: "PS5",
        status: "reserved",
        customers: [{ status: "ACTIVE" }],
      },
      { slotType: "Z2", platform: "PS4", status: "available" },
    ],
  },
  {
    email: "sm2.acc004@psn.com",
    password: "Sm2P@ss#004",
    emailPassword: "SmEm@il#004",
    slots: [
      { slotType: "Z3", platform: "PS5", status: "available" },
      { slotType: "Z3", platform: "PS4", status: "available" },
    ],
  },
  {
    email: "sm2.acc005@psn.com",
    password: "Sm2P@ss#005",
    emailPassword: "SmEm@il#005",
    onlineId: "SpiderHero_05",
    notes: "اکانت VIP",
    slots: [
      {
        slotType: "Z3",
        platform: "PS5",
        status: "sold",
        customers: [{ status: "ACTIVE" }, { status: "ACTIVE" }],
      },
      {
        slotType: "Z2",
        platform: "PS4",
        status: "sold",
        customers: [{ status: "ACTIVE" }],
      },
      { slotType: "Z2", platform: "PS5", status: "disabled" },
    ],
  },
  {
    email: "sm2.acc006@psn.com",
    password: "Sm2P@ss#006",
    emailPassword: "SmEm@il#006",
    slots: [
      { slotType: "Z3", platform: "PS5", status: "available" },
      { slotType: "Z2", platform: "PS4", status: "available" },
    ],
  },
  {
    email: "sm2.acc007@psn.com",
    password: "Sm2P@ss#007",
    emailPassword: "SmEm@il#007",
    status: "disabled",
    slots: [
      {
        slotType: "Z3",
        platform: "PS5",
        status: "disabled",
        customers: [
          { status: "INACTIVE" },
          { status: "CANCELLED" },
        ],
      },
    ],
    histories: [
      { adminName: "محمد مدیری", action: "اکانت غیرفعال شد — نقض قوانین" },
    ],
  },
  {
    email: "sm2.acc008@psn.com",
    password: "Sm2P@ss#008",
    emailPassword: "SmEm@il#008",
    onlineId: "SpiderHero_08",
    slots: [
      {
        slotType: "Z3",
        platform: "PS5",
        status: "sold",
        customers: [{ status: "ACTIVE" }, { status: "TRANSFERRED" }],
      },
      { slotType: "Z2", platform: "PS4", status: "available" },
    ],
  },
  {
    email: "sm2.acc009@psn.com",
    password: "Sm2P@ss#009",
    emailPassword: "SmEm@il#009",
    slots: [
      { slotType: "Z3", platform: "PS5", status: "available" },
      { slotType: "Z2", platform: "PS5", status: "available" },
    ],
  },
  {
    email: "sm2.acc010@psn.com",
    password: "Sm2P@ss#010",
    emailPassword: "SmEm@il#010",
    backupCodes: ["SM2-X1Y2", "SM2-Z3W4", "SM2-P5Q6"],
    slots: [
      {
        slotType: "Z3",
        platform: "PS5",
        status: "sold",
        customers: [{ status: "ACTIVE" }, { status: "ACTIVE" }],
      },
      {
        slotType: "Z3",
        platform: "PS4",
        status: "sold",
        customers: [{ status: "ACTIVE" }],
      },
      { slotType: "Z2", platform: "PS4", status: "available" },
    ],
  },
];

// ── God of War Ragnarök (12 accounts) ─────────────────────────────────────────

function makeGowAccounts(): AccountDef[] {
  return Array.from({ length: 12 }, (_, i): AccountDef => {
    const n = String(i + 1).padStart(3, "0");
    const isSold = i < 8;
    const concurrentOwners = i < 3 ? 3 : i < 6 ? 2 : 1;
    return {
      email: `gow.acc${n}@psn.com`,
      password: `GowP@ss#${n}`,
      emailPassword: `GowEm@il#${n}`,
      onlineId: i % 3 === 0 ? `KratosWarrior_${n}` : undefined,
      notes: i === 4 ? "اکانت ارزی — قیمت‌گذاری ویژه" : undefined,
      status: i === 9 ? "disabled" : "available",
      slots: [
        {
          slotType: "Z3",
          platform: "PS5",
          status: isSold ? "sold" : "available",
          customers: isSold
            ? [
                ...Array.from({ length: concurrentOwners }, () => ({ status: "ACTIVE" as const })),
                ...(i < 4 ? [{ status: "INACTIVE" as const }] : []),
              ]
            : [],
        },
        {
          slotType: "Z2",
          platform: "PS4",
          status: i % 5 === 0 ? "sold" : "available",
          customers: i % 5 === 0 ? [{ status: "ACTIVE" as const }] : [],
        },
      ],
      histories:
        i === 9
          ? [{ adminName: "محمد مدیری", action: "اکانت به دلیل مشکل فنی غیرفعال شد" }]
          : [],
    };
  });
}

// ── GTA V (8 accounts) ────────────────────────────────────────────────────────

function makeGtaAccounts(): AccountDef[] {
  return Array.from({ length: 8 }, (_, i): AccountDef => {
    const n = String(i + 1).padStart(3, "0");
    return {
      email: `gtav.acc${n}@rockstar.com`,
      password: `GtaP@ss#${n}`,
      emailPassword: `GtaEm@il#${n}`,
      onlineId: `GTA5_Heist_${n}`,
      familyEmail: i < 3 ? `gtav.family${n}@rockstar.com` : undefined,
      slots: [
        {
          slotType: "Z3",
          platform: "PS5",
          status: i < 5 ? "sold" : "available",
          customers: i < 5
            ? [
                { status: "ACTIVE" as const },
                ...(i < 2 ? [{ status: "ACTIVE" as const }] : []),
              ]
            : [],
        },
        {
          slotType: "Z2",
          platform: "PS4",
          status: i < 3 ? "sold" : "available",
          customers: i < 3 ? [{ status: "ACTIVE" as const }] : [],
        },
      ],
    };
  });
}

// ── EA FC 24 (15 accounts) ────────────────────────────────────────────────────

function makeFcAccounts(): AccountDef[] {
  return Array.from({ length: 15 }, (_, i): AccountDef => {
    const n = String(i + 1).padStart(3, "0");
    return {
      email: `fc24.acc${n}@ea.com`,
      password: `Fc24P@ss#${n}`,
      emailPassword: `Fc24Em@il#${n}`,
      onlineId: `FcPro_${n}`,
      backupCodes: i < 5 ? [`FC-${n}-A`, `FC-${n}-B`] : undefined,
      status: i === 14 ? "sold" : "available",
      slots: [
        {
          slotType: "Z3",
          platform: "PS5",
          status: i < 10 ? "sold" : "available",
          customers: i < 10
            ? [
                { status: "ACTIVE" as const },
                ...(i < 5 ? [{ status: "ACTIVE" as const }] : []),
                ...(i < 8 ? [{ status: i % 2 === 0 ? "REFUNDED" as const : "INACTIVE" as const }] : []),
              ]
            : [],
        },
        {
          slotType: "Z2",
          platform: "PS4",
          status: i < 7 ? "sold" : "available",
          customers: i < 7 ? [{ status: "ACTIVE" as const }] : [],
        },
        ...(i < 5
          ? [{ slotType: "Z2" as const, platform: "PS5" as const, status: "available" as const }]
          : []),
      ],
    };
  });
}

// ── Mortal Kombat 1 (9 accounts) ─────────────────────────────────────────────

function makeMkAccounts(): AccountDef[] {
  return Array.from({ length: 9 }, (_, i): AccountDef => {
    const n = String(i + 1).padStart(3, "0");
    return {
      email: `mk1.acc${n}@warnerbros.com`,
      password: `Mk1P@ss#${n}`,
      emailPassword: `Mk1Em@il#${n}`,
      onlineId: `MK1_Fighter_${n}`,
      notes: i === 0 ? "اکانت اهداء شده — بدون تخفیف" : undefined,
      slots: [
        {
          slotType: "Z3",
          platform: "PS5",
          status: i < 5 ? "sold" : i === 7 ? "reserved" : "available",
          customers:
            i < 5
              ? [
                  { status: "ACTIVE" as const },
                  ...(i < 2 ? [{ status: "ACTIVE" as const }] : []),
                ]
              : i === 7
              ? [{ status: "ACTIVE" as const }]
              : [],
        },
        {
          slotType: "Z2",
          platform: "PS4",
          status: i < 3 ? "sold" : "available",
          customers: i < 3 ? [{ status: "ACTIVE" as const }] : [],
        },
      ],
    };
  });
}

// ── Activity Log ──────────────────────────────────────────────────────────────

async function seedActivityLog() {
  const entries = [
    { adminId: "admin-super-001", action: "ورود به سیستم", ipAddress: "192.168.1.1" },
    { adminId: "admin-super-001", action: "مشاهده لیست بازی‌ها", ipAddress: "192.168.1.1" },
    { adminId: "admin-super-001", action: "بروزرسانی پروفایل", ipAddress: "192.168.1.1" },
  ];
  for (const e of entries) {
    await db.insert(activityLogsTable).values(e);
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  // Safety guard: this seed truncates ALL domain tables.
  // It must NOT run on production or staging databases accidentally.
  if (process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
    console.error("❌ Refusing to run destructive seed.");
    console.error(
      "   This seed will TRUNCATE all domain tables (accounts, slots, customers, games, admins, etc.).",
    );
    console.error(
      "   Set ALLOW_DESTRUCTIVE_SEED=true only for local/dev databases.",
    );
    console.error(
      "   Example: ALLOW_DESTRUCTIVE_SEED=true pnpm --filter @workspace/scripts run seed",
    );
    process.exit(1);
  }

  console.log("🌱 Starting PlaySyncer Phase 1.5 seed...\n");
  console.log("⚠️  ALLOW_DESTRUCTIVE_SEED=true — all tables will be cleared.\n");

  await clearAll();
  await seedAdmin();
  await seedGames();

  console.log("\n📦 Seeding game accounts...");
  await seedAccounts("game-spiderman-2", spidermanAccounts);
  console.log("  ✓ Spider-Man 2: 10 accounts");

  await seedAccounts("game-gow-ragnarok", makeGowAccounts());
  console.log("  ✓ God of War Ragnarök: 12 accounts");

  await seedAccounts("game-gtav", makeGtaAccounts());
  console.log("  ✓ GTA V: 8 accounts");

  await seedAccounts("game-fc24", makeFcAccounts());
  console.log("  ✓ EA FC 24: 15 accounts");

  await seedAccounts("game-mk1", makeMkAccounts());
  console.log("  ✓ Mortal Kombat 1: 9 accounts");

  await seedActivityLog();

  console.log("\n✅ Seed complete — 54 accounts with concurrent multi-owner model");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
