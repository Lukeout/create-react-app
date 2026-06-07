import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Anthropic from "@anthropic-ai/sdk";
import { runAgent, type ChatTurn } from "./agent.js";
import type { FinancialContext } from "./tools.js";

dotenv.config();

const PORT = Number(process.env.PORT ?? 8787);
const MODEL = process.env.PLUTUS_MODEL ?? "claude-opus-4-8";
const EFFORT = process.env.PLUTUS_EFFORT ?? "medium";
const API_KEY = process.env.ANTHROPIC_API_KEY;

const client = API_KEY ? new Anthropic({ apiKey: API_KEY }) : null;

const app = express();
app.use(cors());
app.use(express.json({ limit: "4mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, enabled: Boolean(client), model: MODEL });
});

app.post("/api/agent/chat", async (req, res) => {
  const { messages, context } = req.body as {
    messages?: ChatTurn[];
    context?: FinancialContext;
  };

  if (!Array.isArray(messages) || !context) {
    return res.status(400).json({ error: "messages[] and context are required." });
  }

  // Graceful path when the operator hasn't configured a key.
  if (!client) {
    return res.json({
      enabled: false,
      tools: [],
      reply:
        "The AI agent isn't enabled on this server yet. To turn it on, add an " +
        "ANTHROPIC_API_KEY to server/.env and restart. Until then, all of your " +
        "tracking, charts, and the data dividend work normally.",
    });
  }

  try {
    const result = await runAgent(client, MODEL, EFFORT, messages, context);
    res.json({ enabled: true, ...result });
  } catch (err) {
    console.error("agent error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `Agent failed: ${message}` });
  }
});

app.listen(PORT, () => {
  console.log(`Plutus agent server on http://localhost:${PORT}`);
  console.log(
    client
      ? `  Model: ${MODEL} (effort: ${EFFORT}) — agent enabled.`
      : "  No ANTHROPIC_API_KEY set — agent will return a friendly disabled message.",
  );
});
