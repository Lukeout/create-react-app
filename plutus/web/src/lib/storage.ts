import type {
  Account,
  ChatMessage,
  DividendState,
  NetWorthSnapshot,
  Settings,
  Transaction,
} from "../types";

// ---------------------------------------------------------------------------
// Local-first persistence.
//
// Plutus keeps *all* financial data in the browser's localStorage, behind this
// thin repository so the backend can be swapped in later (IndexedDB, an
// encrypted vault, a sync server) without touching the rest of the app. The
// agent and data-dividend features only ever see data the user explicitly
// sends; nothing is uploaded by default.
// ---------------------------------------------------------------------------

const PREFIX = "plutus.v1.";

const KEYS = {
  accounts: PREFIX + "accounts",
  transactions: PREFIX + "transactions",
  snapshots: PREFIX + "snapshots",
  settings: PREFIX + "settings",
  dividend: PREFIX + "dividend",
  chat: PREFIX + "chat",
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // Quota or private-mode failures shouldn't crash the UI.
    console.warn("Plutus: failed to persist", key, err);
  }
}

export const defaultSettings: Settings = {
  currency: "USD",
  displayName: "You",
  seeded: false,
};

export const defaultDividend: DividendState = {
  enrolled: false,
  categories: {
    netWorthBand: false,
    spendingByCategory: false,
    incomeBand: false,
    investmentAllocation: false,
    demographics: false,
  },
  demographics: {},
  balance: 0,
  ledger: [],
};

export const db = {
  loadAccounts: (): Account[] => read<Account[]>(KEYS.accounts, []),
  saveAccounts: (a: Account[]) => write(KEYS.accounts, a),

  loadTransactions: (): Transaction[] => read<Transaction[]>(KEYS.transactions, []),
  saveTransactions: (t: Transaction[]) => write(KEYS.transactions, t),

  loadSnapshots: (): NetWorthSnapshot[] => read<NetWorthSnapshot[]>(KEYS.snapshots, []),
  saveSnapshots: (s: NetWorthSnapshot[]) => write(KEYS.snapshots, s),

  loadSettings: (): Settings => ({ ...defaultSettings, ...read(KEYS.settings, {}) }),
  saveSettings: (s: Settings) => write(KEYS.settings, s),

  loadDividend: (): DividendState => ({ ...defaultDividend, ...read(KEYS.dividend, {}) }),
  saveDividend: (d: DividendState) => write(KEYS.dividend, d),

  loadChat: (): ChatMessage[] => read<ChatMessage[]>(KEYS.chat, []),
  saveChat: (c: ChatMessage[]) => write(KEYS.chat, c),

  /** Erase everything Plutus has stored on this device. */
  clearAll: () => {
    for (const key of Object.values(KEYS)) localStorage.removeItem(key);
  },
};
