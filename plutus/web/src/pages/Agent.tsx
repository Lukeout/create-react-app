import { useEffect, useRef, useState } from "react";
import { useStore } from "../state/StoreContext";
import type { ChatMessage } from "../types";
import { uid } from "../lib/format";
import { sendAgentMessage, type AgentContext, type AgentTurn } from "../lib/api";
import { Icon } from "../components/icons";

const SUGGESTIONS = [
  "How am I doing overall?",
  "Where is most of my money going this month?",
  "How much could I save by cutting dining out?",
  "What should I pay down first?",
];

export function Agent() {
  const { chat, pushChat, patchChat, clearChat, accounts, transactions, settings } =
    useStore();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [chat]);

  const buildContext = (): AgentContext => ({
    currency: settings.currency,
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      balance: a.balance,
      institution: a.institution,
      archived: a.archived,
    })),
    transactions,
  });

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setInput("");

    const userMsg: ChatMessage = {
      id: uid("msg"),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    const pending: ChatMessage = {
      id: uid("msg"),
      role: "assistant",
      content: "",
      pending: true,
      createdAt: new Date().toISOString(),
    };
    pushChat(userMsg);
    pushChat(pending);
    setBusy(true);

    const history: AgentTurn[] = [
      ...chat
        .filter((m) => !m.pending && !m.error)
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user" as const, content: trimmed },
    ];

    try {
      const reply = await sendAgentMessage(history, buildContext());
      patchChat(pending.id, {
        content: reply.reply,
        tools: reply.tools,
        pending: false,
      });
    } catch (err) {
      patchChat(pending.id, {
        content:
          err instanceof Error
            ? `Couldn't reach the agent: ${err.message}`
            : "Something went wrong reaching the agent.",
        pending: false,
        error: true,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Agent</h1>
          <p>Ask anything about your money. Your data is sent only when you ask.</p>
        </div>
        {chat.length > 0 && (
          <button className="btn ghost" onClick={clearChat}>
            Clear chat
          </button>
        )}
      </div>

      <div className="card pad-lg chat">
        <div className="chat-scroll" ref={scrollRef}>
          {chat.length === 0 && (
            <div className="empty" style={{ margin: "auto 0" }}>
              <div
                className="brand-mark"
                style={{ margin: "0 auto 14px", width: 44, height: 44 }}
              >
                <Icon name="spark" width={22} height={22} />
              </div>
              <p style={{ maxWidth: 380, margin: "0 auto" }}>
                I can see your accounts and transactions when you ask. Try one of
                these to start:
              </p>
            </div>
          )}

          {chat.map((m) => (
            <div key={m.id} className={`bubble ${m.role} ${m.error ? "error" : ""}`}>
              {m.pending ? (
                <span className="dot-typing">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                m.content
              )}
              {m.tools && m.tools.length > 0 && (
                <div className="tool-tags">
                  {m.tools.map((t, i) => (
                    <span className="tool-tag" key={i}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {chat.length === 0 && (
          <div className="suggestions">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="chat-input">
          <textarea
            placeholder="Ask about your finances…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
          />
          <button
            className="btn primary"
            onClick={() => send(input)}
            disabled={busy || input.trim() === ""}
          >
            <Icon name="send" />
          </button>
        </div>
      </div>
    </>
  );
}
