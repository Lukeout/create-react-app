import type { Account, Transaction } from "../types";

// Client for the optional AI agent (server/). The financial snapshot is sent
// only when the user sends a chat message — it is never uploaded in the
// background. The agent server keeps the Anthropic API key; the browser never
// sees it.

export interface AgentContext {
  currency: string;
  accounts: Pick<
    Account,
    "id" | "name" | "type" | "balance" | "institution" | "archived"
  >[];
  transactions: Transaction[];
}

export interface AgentTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AgentReply {
  reply: string;
  tools: string[];
  /** False when the server has no API key configured. */
  enabled: boolean;
}

const MAX_TX = 500;

export async function sendAgentMessage(
  history: AgentTurn[],
  context: AgentContext,
): Promise<AgentReply> {
  // Trim to the most recent transactions to keep the payload small.
  const transactions = [...context.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_TX);

  const res = await fetch("/api/agent/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: history,
      context: { ...context, transactions },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Agent request failed (${res.status}). ${text}`.trim());
  }

  return (await res.json()) as AgentReply;
}
