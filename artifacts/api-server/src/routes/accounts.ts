import { Router } from "express";
import { accountService } from "../services/AccountService";
import { slotService, SlotError } from "../services/SlotService";
import { customerService, CustomerError } from "../services/CustomerService";
import { accountRepository } from "../repositories/AccountRepository";
import { accountSlotRepository } from "../repositories/AccountSlotRepository";
import { gameRepository } from "../repositories/GameRepository";
import {
  createAccountSchema,
  updateAccountSchema,
  createSlotSchema,
  updateSlotSchema,
  assignCustomerSchema,
  updateCustomerStatusSchema,
} from "../validators/inventoryValidators";

const router = Router();

// ── GET /api/games/:gameId/accounts ─────────────────────────────────────────
// Returns game metadata + all deeply hydrated accounts for that game.
// O(5) DB queries regardless of account count (batch hydration pattern).
router.get("/games/:gameId/accounts", async (req, res) => {
  const { gameId } = req.params;
  const result = await accountService.getHydratedAccountsByGame(gameId);
  if (!result) {
    return res.status(404).json({ error: "Game not found" });
  }
  return res.json(result);
});

// ── POST /api/accounts ───────────────────────────────────────────────────────
// Creates a new account. inventoryNumber is auto-assigned (max+1 within game).
router.post("/accounts", async (req, res) => {
  const parsed = createAccountSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const data = parsed.data;

  // Validate game exists before attempting insert (documents 404 per OpenAPI spec)
  const game = await gameRepository.findById(data.gameId);
  if (!game) {
    return res.status(404).json({ error: "Game not found" });
  }

  const inventoryNumber = await accountRepository.nextInventoryNumber(
    data.gameId,
  );

  let account;
  try {
    account = await accountRepository.create({ ...data, inventoryNumber });
  } catch (err: unknown) {
    // Concurrent inserts can race on the (gameId, inventoryNumber) unique index.
    // The index protects data integrity; surface a clean 409 instead of a 500.
    // TODO: replace nextInventoryNumber + insert with a DB sequence or serializable TX.
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("unique") || msg.includes("duplicate")) {
      return res.status(409).json({
        error: "Concurrent account creation conflict on inventoryNumber. Retry the request.",
        code: "INVENTORY_NUMBER_CONFLICT",
      });
    }
    throw err;
  }

  const hydrated = await accountService.getHydratedAccount(account.id);
  return res.status(201).json(hydrated);
});

// ── GET /api/accounts/:id ────────────────────────────────────────────────────
// Returns a single deeply hydrated account with slots, customers and histories.
// O(3) DB queries (account + slots + customers/histories in parallel).
router.get("/accounts/:id", async (req, res) => {
  const { id } = req.params;
  const result = await accountService.getHydratedAccount(id);
  if (!result) {
    return res.status(404).json({ error: "Account not found" });
  }
  return res.json(result);
});

// ── PATCH /api/accounts/:id ──────────────────────────────────────────────────
// Partially updates account fields. gameId is immutable.
router.patch("/accounts/:id", async (req, res) => {
  const { id } = req.params;
  const parsed = updateAccountSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const updated = await accountRepository.update(id, parsed.data);
  if (!updated) {
    return res.status(404).json({ error: "Account not found" });
  }
  const hydrated = await accountService.getHydratedAccount(id);
  return res.json(hydrated);
});

// ── POST /api/accounts/:accountId/slots ──────────────────────────────────────
// Adds a capacity slot to an account.
// The DB enforces uniqueIndex(accountId, slotType, platform).
router.post("/accounts/:accountId/slots", async (req, res) => {
  const { accountId } = req.params;
  const parsed = createSlotSchema.safeParse({ ...req.body, accountId });
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  // Validate account exists before attempting insert (documents 404 per OpenAPI spec)
  const account = await accountRepository.findById(accountId);
  if (!account) {
    return res.status(404).json({ error: "Account not found" });
  }

  try {
    const rawSlot = await accountSlotRepository.create(parsed.data);
    // Return hydrated shape (activeCustomers / historicalCustomers) per OpenAPI AccountSlot contract
    const slot = await accountService.getHydratedSlot(rawSlot.id);
    return res.status(201).json(slot);
  } catch (err: unknown) {
    // Unique constraint violation from the DB
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("unique") || msg.includes("duplicate")) {
      return res
        .status(400)
        .json({ error: "Duplicate slot: this (slotType, platform) pair already exists on the account." });
    }
    throw err;
  }
});

// ── PATCH /api/slots/:slotId ─────────────────────────────────────────────────
// Transitions a slot to a new status via the state machine.
// Returns hydrated AccountSlot shape per OpenAPI contract.
router.patch("/slots/:slotId", async (req, res) => {
  const { slotId } = req.params;
  const parsed = updateSlotSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    await slotService.transitionStatus(slotId, parsed.data.status);
    // Re-fetch hydrated shape so response includes customers arrays per OpenAPI contract
    const slot = await accountService.getHydratedSlot(slotId);
    if (!slot) return res.status(404).json({ error: "Slot not found after update" });
    return res.json(slot);
  } catch (err) {
    if (err instanceof SlotError) {
      const status = err.code === "NOT_FOUND" ? 404 : 400;
      return res.status(status).json({ error: err.message, code: err.code });
    }
    throw err;
  }
});

// ── POST /api/slots/:slotId/release ──────────────────────────────────────────
// Explicit reserved→available release (separate from generic PATCH).
// Returns hydrated AccountSlot shape per OpenAPI contract.
router.post("/slots/:slotId/release", async (req, res) => {
  const { slotId } = req.params;
  try {
    await slotService.releaseSlot(slotId);
    // Re-fetch hydrated shape so response includes customers arrays per OpenAPI contract
    const slot = await accountService.getHydratedSlot(slotId);
    if (!slot) return res.status(404).json({ error: "Slot not found after release" });
    return res.json(slot);
  } catch (err) {
    if (err instanceof SlotError) {
      const status = err.code === "NOT_FOUND" ? 404 : 400;
      return res.status(status).json({ error: err.message, code: err.code });
    }
    throw err;
  }
});

// ── POST /api/slots/:slotId/customers ────────────────────────────────────────
// Assigns a new customer to a slot.
// Multiple ACTIVE customers per slot are intentionally allowed.
router.post("/slots/:slotId/customers", async (req, res) => {
  const { slotId } = req.params;
  const parsed = assignCustomerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const customer = await customerService.assignCustomer(slotId, parsed.data);
    return res.status(201).json(customer);
  } catch (err) {
    if (err instanceof CustomerError) {
      const status =
        err.code === "SLOT_NOT_FOUND" || err.code === "ACCOUNT_NOT_FOUND"
          ? 404
          : 409;
      return res.status(status).json({ error: err.message, code: err.code });
    }
    throw err;
  }
});

// ── PATCH /api/customers/:customerId/status ──────────────────────────────────
// Deactivates a customer assignment (ACTIVE → terminal state).
// Terminal states are immutable — rejected with 409 if already terminal.
router.patch("/customers/:customerId/status", async (req, res) => {
  const { customerId } = req.params;
  const parsed = updateCustomerStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const customer = await customerService.deactivateCustomer(
      customerId,
      parsed.data.status,
    );
    return res.json(customer);
  } catch (err) {
    if (err instanceof CustomerError) {
      if (err.code === "CUSTOMER_NOT_FOUND") {
        return res.status(404).json({ error: err.message, code: err.code });
      }
      if (err.code === "TERMINAL_STATE") {
        return res.status(409).json({ error: err.message, code: err.code });
      }
      return res.status(400).json({ error: err.message, code: err.code });
    }
    throw err;
  }
});

export default router;
