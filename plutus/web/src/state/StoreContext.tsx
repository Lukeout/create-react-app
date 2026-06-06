import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Account,
  ChatMessage,
  DividendState,
  NetWorthSnapshot,
  Settings,
  Transaction,
} from "../types";
import { db } from "../lib/storage";
import { createSeedData } from "../lib/seed";
import { uid } from "../lib/format";
import { computeNetWorth, type NetWorth } from "../lib/finance";

type AccountInput = Omit<Account, "id" | "createdAt" | "updatedAt">;
type TransactionInput = Omit<Transaction, "id" | "createdAt">;

interface StoreValue {
  accounts: Account[];
  transactions: Transaction[];
  snapshots: NetWorthSnapshot[];
  settings: Settings;
  dividend: DividendState;
  chat: ChatMessage[];
  netWorth: NetWorth;

  addAccount: (input: AccountInput) => Account;
  updateAccount: (id: string, patch: Partial<AccountInput>) => void;
  deleteAccount: (id: string) => void;

  addTransaction: (input: TransactionInput) => Transaction;
  updateTransaction: (id: string, patch: Partial<TransactionInput>) => void;
  deleteTransaction: (id: string) => void;

  updateSettings: (patch: Partial<Settings>) => void;
  setDividend: (next: DividendState) => void;

  pushChat: (msg: ChatMessage) => void;
  patchChat: (id: string, patch: Partial<ChatMessage>) => void;
  clearChat: () => void;

  resetDemoData: () => void;
  eraseEverything: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>(() => db.loadAccounts());
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    db.loadTransactions(),
  );
  const [snapshots, setSnapshots] = useState<NetWorthSnapshot[]>(() =>
    db.loadSnapshots(),
  );
  const [settings, setSettings] = useState<Settings>(() => db.loadSettings());
  const [dividend, setDividendState] = useState<DividendState>(() =>
    db.loadDividend(),
  );
  const [chat, setChat] = useState<ChatMessage[]>(() => db.loadChat());

  // First-run: load demo data so the dashboard isn't empty.
  useEffect(() => {
    if (!settings.seeded && accounts.length === 0) {
      const seed = createSeedData();
      setAccounts(seed.accounts);
      setTransactions(seed.transactions);
      setSnapshots(seed.snapshots);
      setSettings((s) => ({ ...s, seeded: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist on change.
  useEffect(() => db.saveAccounts(accounts), [accounts]);
  useEffect(() => db.saveTransactions(transactions), [transactions]);
  useEffect(() => db.saveSnapshots(snapshots), [snapshots]);
  useEffect(() => db.saveSettings(settings), [settings]);
  useEffect(() => db.saveDividend(dividend), [dividend]);
  useEffect(() => db.saveChat(chat), [chat]);

  const now = () => new Date().toISOString();

  const addAccount = useCallback((input: AccountInput) => {
    const acct: Account = {
      ...input,
      id: uid("acct"),
      createdAt: now(),
      updatedAt: now(),
    };
    setAccounts((prev) => [...prev, acct]);
    return acct;
  }, []);

  const updateAccount = useCallback(
    (id: string, patch: Partial<AccountInput>) => {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, ...patch, updatedAt: now() } : a,
        ),
      );
    },
    [],
  );

  const deleteAccount = useCallback((id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    setTransactions((prev) => prev.filter((t) => t.accountId !== id));
  }, []);

  const addTransaction = useCallback((input: TransactionInput) => {
    const tx: Transaction = { ...input, id: uid("tx"), createdAt: now() };
    setTransactions((prev) => [tx, ...prev]);
    return tx;
  }, []);

  const updateTransaction = useCallback(
    (id: string, patch: Partial<TransactionInput>) => {
      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      );
    },
    [],
  );

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setDividend = useCallback((next: DividendState) => {
    setDividendState(next);
  }, []);

  const pushChat = useCallback((msg: ChatMessage) => {
    setChat((prev) => [...prev, msg]);
  }, []);

  const patchChat = useCallback((id: string, patch: Partial<ChatMessage>) => {
    setChat((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const clearChat = useCallback(() => setChat([]), []);

  const resetDemoData = useCallback(() => {
    const seed = createSeedData();
    setAccounts(seed.accounts);
    setTransactions(seed.transactions);
    setSnapshots(seed.snapshots);
    setSettings((s) => ({ ...s, seeded: true }));
    setChat([]);
  }, []);

  const eraseEverything = useCallback(() => {
    db.clearAll();
    setAccounts([]);
    setTransactions([]);
    setSnapshots([]);
    setChat([]);
    setDividendState(db.loadDividend());
    setSettings((s) => ({ ...db.loadSettings(), seeded: true, currency: s.currency }));
  }, []);

  const netWorth = useMemo(() => computeNetWorth(accounts), [accounts]);

  const value: StoreValue = {
    accounts,
    transactions,
    snapshots,
    settings,
    dividend,
    chat,
    netWorth,
    addAccount,
    updateAccount,
    deleteAccount,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateSettings,
    setDividend,
    pushChat,
    patchChat,
    clearChat,
    resetDemoData,
    eraseEverything,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within a StoreProvider");
  return ctx;
}
