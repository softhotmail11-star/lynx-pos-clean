// LYNX POS - localStorage-backed reactive store
import { useSyncExternalStore } from "react";

export type PosType = "S" | "R"; // Supermarket | Restaurant

export interface Permissions {
  discount: boolean;
  changePrice: boolean;
  dineIn: boolean;
  takeaway: boolean;
  delivery: boolean;
  endOfDay: boolean;
  showReports: boolean;
  void: boolean;
  openDrawer: boolean;
  settings: boolean;
  userSettings: boolean;
}

export interface User {
  id: string;
  name: string;
  password: string;
  posType: PosType;
  permissions: Permissions;
}

export interface Branch { id: string; name: string; }
export interface KitchenPrinter { id: string; name: string; }

export interface Settings {
  company: string;
  phone: string;
  vat: string;
  regNumber: string;
  branches: Branch[];
  currency1: string; // USD
  currency2: string; // LL / GNF / CFA
  exchangeRate: number; // 1 currency1 = X currency2
  decimalCash: boolean;
  defaultPrinter: string;
  kitchenPrinters: KitchenPrinter[];
  vatPercent: number;
  allowUserSettings: boolean;
  printKitchenOrder: boolean;
}

export interface Category { id: string; name: string; color: string; }
export interface Modifier { id: string; name: string; price: number; }
export interface Item {
  id: string;
  name: string;
  categoryId: string;
  color: string;
  price: number;
  cost: number;
  qty: number;
  barcode?: string;
  brand?: string;
  size?: string;
  vatable: boolean;
  image?: string;
  modifierIds?: string[];
}

export interface CartLine {
  itemId: string;
  name: string;
  price: number;
  qty: number;
  discount: number; // per-line %
  modifiers?: { name: string; price: number }[];
}

export type OrderType = "dinein" | "takeaway" | "delivery" | "retail";

export interface Customer { id: string; name: string; phone: string; address: string; }

export interface Invoice {
  id: string;
  number: number;
  branchId: string;
  userId: string;
  userName: string;
  date: string;
  type: OrderType;
  tableNo?: number;
  customerId?: string;
  customerName?: string;
  lines: CartLine[];
  invoiceDiscount: number; // %
  vat: number;
  subtotal: number;
  total: number;
  paid: { currency: string; amount: number }[];
  change?: { currency: string; amount: number };
  voided?: boolean;
}

export interface Supplier { id: string; name: string; phone: string; }
export interface Purchase {
  id: string; date: string; branchId: string; supplierId: string; supplierName: string;
  currency: string; lines: { itemId: string; name: string; qty: number; cost: number; price: number; vatable: boolean }[];
  total: number;
}
export interface Quotation extends Purchase {}
export interface PayMovement { id: string; date: string; type: "in"|"out"; amount: number; currency: string; note: string; }

export interface Day {
  startedAt: string;
  closedAt?: string;
  openingFloat: number;
  invoiceIds: string[];
}

export interface State {
  appUnlocked: boolean;
  currentUserId: string | null;
  settings: Settings;
  users: User[];
  categories: Category[];
  items: Item[];
  modifiers: Modifier[];
  customers: Customer[];
  suppliers: Supplier[];
  invoices: Invoice[];
  purchases: Purchase[];
  quotations: Quotation[];
  payments: PayMovement[];
  days: Day[];
  currentDay: Day | null;
  invoiceCounter: number;
  occupiedTables: number[];
  tableOrders: Record<number, { lines: CartLine[]; invoiceDiscount: number; openedAt: string }>;
  currentInvoice?: Invoice | null;
}

const KEY = "lynx-pos-state-v1";

export const defaultPermissions = (): Permissions => ({
  discount: true, changePrice: true, dineIn: true, takeaway: true,
  delivery: true, endOfDay: true, showReports: true, void: true,
  openDrawer: true, settings: true, userSettings: true,
});

const initialState: State = {
  appUnlocked: false,
  currentUserId: null,
  settings: {
    company: "LYNX Store",
    phone: "",
    vat: "",
    regNumber: "",
    branches: [{ id: "b1", name: "Main Branch" }],
    currency1: "USD",
    currency2: "LL",
    exchangeRate: 90000,
    decimalCash: true,
    defaultPrinter: "Default Printer",
    kitchenPrinters: [{ id: "kt1", name: "KT1" }],
    vatPercent: 11,
    allowUserSettings: true,
    printKitchenOrder: false,
  },
  users: [
    {
      id: "u1", name: "Admin", password: "1234", posType: "S",
      permissions: defaultPermissions(),
    },
    {
      id: "u2", name: "Restaurant Cashier", password: "1234", posType: "R",
      permissions: defaultPermissions(),
    },
  ],
  categories: [
    { id: "c1", name: "Drinks", color: "#3b82f6" },
    { id: "c2", name: "Snacks", color: "#10b981" },
    { id: "c3", name: "Mains", color: "#f59e0b" },
  ],
  items: [
    { id: "i1", name: "Coca Cola", categoryId: "c1", color: "#ef4444", price: 1.5, cost: 0.7, qty: 100, vatable: true },
    { id: "i2", name: "Water", categoryId: "c1", color: "#06b6d4", price: 0.5, cost: 0.2, qty: 200, vatable: false },
    { id: "i3", name: "Chips", categoryId: "c2", color: "#84cc16", price: 1.0, cost: 0.4, qty: 50, vatable: true },
    { id: "i4", name: "Burger", categoryId: "c3", color: "#f97316", price: 5.0, cost: 2.0, qty: 30, vatable: true },
    { id: "i5", name: "Pizza", categoryId: "c3", color: "#dc2626", price: 8.0, cost: 3.0, qty: 20, vatable: true },
  ],
  modifiers: [
    { id: "m1", name: "Extra Cheese", price: 1.0 },
    { id: "m2", name: "No Onion", price: 0 },
  ],
  customers: [],
  suppliers: [{ id: "s1", name: "Main Supplier", phone: "" }],
  invoices: [],
  purchases: [],
  quotations: [],
  payments: [],
  days: [],
  currentDay: null,
  invoiceCounter: 1,
  occupiedTables: [],
  tableOrders: {},
  currentInvoice: null,
};

let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  if (typeof window === "undefined") return initialState;
  try {
    const deviceUnlocked = localStorage.getItem("lynx-device-unlocked") === "1";
    const raw = localStorage.getItem(KEY);
    const base = raw ? { ...initialState, ...JSON.parse(raw) } : initialState;
    return { ...base, appUnlocked: deviceUnlocked || base.appUnlocked };
  } catch { return initialState; }
}
function persist() {
  if (typeof window !== "undefined") {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
}
function emit() { listeners.forEach(l => l()); }

export function getState() { return state; }
export function setState(updater: (s: State) => Partial<State> | void) {
  const patch = updater(state);
  state = patch ? { ...state, ...patch } : { ...state };
  persist();
  emit();
}
export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => selector(state),
    () => selector(initialState),
  );
}

export const uid = () => Math.random().toString(36).slice(2, 10);

// ============ Actions ============
export const actions = {
  unlockApp: (pwd: string) => {
    if (pwd === "abbassalman71378810@") {
      if (typeof window !== "undefined") localStorage.setItem("lynx-device-unlocked", "1");
      setState(() => ({ appUnlocked: true }));
      return true;
    }
    return false;
  },
  lockApp: () => setState(() => ({ currentUserId: null })),
  loginUser: (userId: string, pwd: string) => {
    const u = state.users.find(x => x.id === userId);
    if (u && u.password === pwd) {
      setState(() => ({ currentUserId: userId }));
      return true;
    }
    return false;
  },
  logoutUser: () => setState(() => ({ currentUserId: null })),

  updateSettings: (patch: Partial<Settings>) =>
    setState(s => ({ settings: { ...s.settings, ...patch } })),

  addUser: (u: Omit<User, "id">) =>
    setState(s => ({ users: [...s.users, { ...u, id: uid() }] })),
  updateUser: (id: string, patch: Partial<User>) =>
    setState(s => ({ users: s.users.map(u => u.id === id ? { ...u, ...patch } : u) })),
  deleteUser: (id: string) =>
    setState(s => ({ users: s.users.filter(u => u.id !== id) })),

  addCategory: (c: Omit<Category, "id">) =>
    setState(s => ({ categories: [...s.categories, { ...c, id: uid() }] })),
  deleteCategory: (id: string) =>
    setState(s => ({ categories: s.categories.filter(c => c.id !== id) })),

  addItem: (i: Omit<Item, "id">) =>
    setState(s => ({ items: [...s.items, { ...i, id: uid() }] })),
  updateItem: (id: string, patch: Partial<Item>) =>
    setState(s => ({ items: s.items.map(i => i.id === id ? { ...i, ...patch } : i) })),
  deleteItem: (id: string) =>
    setState(s => ({ items: s.items.filter(i => i.id !== id) })),

  addSupplier: (s2: Omit<Supplier, "id">) =>
    setState(s => ({ suppliers: [...s.suppliers, { ...s2, id: uid() }] })),

  addCustomer: (c: Omit<Customer, "id">) => {
    const id = uid();
    setState(s => ({ customers: [...s.customers, { ...c, id }] }));
    return id;
  },

  recordPurchase: (p: Omit<Purchase, "id">) => {
    const id = uid();
    setState(s => {
      const items = [...s.items];
      p.lines.forEach(l => {
        const idx = items.findIndex(i => i.id === l.itemId);
        if (idx >= 0) items[idx] = { ...items[idx], qty: items[idx].qty + l.qty, cost: l.cost, price: l.price };
      });
      return { purchases: [...s.purchases, { ...p, id }], items };
    });
  },
  recordQuotation: (q: Omit<Quotation, "id">) => {
    setState(s => ({ quotations: [...s.quotations, { ...q, id: uid() }] }));
  },
  recordPayment: (p: Omit<PayMovement, "id">) =>
    setState(s => ({ payments: [...s.payments, { ...p, id: uid() }] })),

  saveInvoice: (inv: Omit<Invoice, "id" | "number">) => {
    const id = uid();
    setState(s => {
      const number = s.invoiceCounter;
      const fullInv: Invoice = { ...inv, id, number };
      const items = [...s.items];
      inv.lines.forEach(l => {
        const idx = items.findIndex(i => i.id === l.itemId);
        if (idx >= 0) items[idx] = { ...items[idx], qty: items[idx].qty - l.qty };
      });
      let occupied = s.occupiedTables;
      if (inv.type === "dinein" && inv.tableNo) {
        occupied = occupied.filter(t => t !== inv.tableNo);
      }
      const day = s.currentDay
        ? { ...s.currentDay, invoiceIds: [...s.currentDay.invoiceIds, id] }
        : s.currentDay;
      return {
        invoices: [...s.invoices, fullInv],
        invoiceCounter: number + 1,
        items, occupiedTables: occupied, currentDay: day,
      };
    });
    return id;
  },
  voidInvoice: (id: string) =>
    setState(s => ({
      invoices: s.invoices.map(i => i.id === id ? { ...i, voided: true } : i),
      items: (() => {
        const inv = s.invoices.find(i => i.id === id);
        if (!inv) return s.items;
        const items = [...s.items];
        inv.lines.forEach(l => {
          const idx = items.findIndex(it => it.id === l.itemId);
          if (idx >= 0) items[idx] = { ...items[idx], qty: items[idx].qty + l.qty };
        });
        return items;
      })(),
    })),

  updateInvoice: (id: string, patch: Partial<Invoice>) =>
    setState(s => {
      const old = s.invoices.find(i => i.id === id);
      if (!old) return {};
      // restore stock from old lines, deduct from new lines
      const items = [...s.items];
      old.lines.forEach(l => {
        const idx = items.findIndex(i => i.id === l.itemId);
        if (idx >= 0) items[idx] = { ...items[idx], qty: items[idx].qty + l.qty };
      });
      const newLines = patch.lines ?? old.lines;
      newLines.forEach(l => {
        const idx = items.findIndex(i => i.id === l.itemId);
        if (idx >= 0) items[idx] = { ...items[idx], qty: items[idx].qty - l.qty };
      });
      return {
        items,
        invoices: s.invoices.map(i => i.id === id ? { ...i, ...patch } : i),
      };
    }),

  occupyTable: (n: number) =>
    setState(s => s.occupiedTables.includes(n) ? {} : ({ occupiedTables: [...s.occupiedTables, n] })),

  saveTableOrder: (n: number, lines: CartLine[], invoiceDiscount: number) =>
    setState(s => {
      const existing = s.tableOrders[n];
      const openedAt = existing?.openedAt || new Date().toISOString();
      return {
        tableOrders: { ...s.tableOrders, [n]: { lines, invoiceDiscount, openedAt } },
        occupiedTables: s.occupiedTables.includes(n) ? s.occupiedTables : [...s.occupiedTables, n],
      };
    }),
  clearTableOrder: (n: number) =>
    setState(s => {
      const { [n]: _, ...rest } = s.tableOrders;
      return { tableOrders: rest, occupiedTables: s.occupiedTables.filter(t => t !== n) };
    }),

  startDay: (openingFloat: number) =>
    setState(() => ({ currentDay: { startedAt: new Date().toISOString(), openingFloat, invoiceIds: [] } })),
  closeDay: () => setState(s => {
    if (!s.currentDay) return {};
    const closed = { ...s.currentDay, closedAt: new Date().toISOString() };
    return { days: [...s.days, closed], currentDay: null };
  }),

  resetAll: () => { state = initialState; persist(); emit(); },
};

export function currentUser() {
  return state.users.find(u => u.id === state.currentUserId) || null;
}

export function formatMoney(amount: number, currency: string, decimal = true) {
  const n = decimal ? amount.toFixed(2) : Math.round(amount).toString();
  return `${currency === "USD" ? "$" : ""}${n}${currency !== "USD" ? " " + currency : ""}`;
}
