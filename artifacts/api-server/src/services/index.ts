export { GameService, gameService } from "./GameService";
export { AccountService, accountService } from "./AccountService";
export { SlotService, SlotError, slotService } from "./SlotService";
export { CustomerService, CustomerError, customerService } from "./CustomerService";
export type {
  HydratedAccount,
  HydratedGameAccounts,
  SerializedSlot,
  SerializedCustomer,
  SerializedHistory,
} from "./AccountService";
export type { AssignCustomerInput } from "./CustomerService";
