import Anthropic from "@anthropic-ai/sdk";
import {
  TOOL_DEFINITIONS,
  runTool,
  type FinancialContext,
} from "./tools.js";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AgentResult {
  reply: string;
  tools: string[];
}

const MAX_TOOL_ROUNDS = 6;

function systemPrompt(ctx: FinancialContext): string {
  return [
    "You are Plutus, a sharp and friendly personal-finance agent embedded in an",
    "open-source net-worth tracking app. The user is asking about their own money.",
    "",
    "Operating rules:",
    `- The user's display currency is ${ctx.currency}. Always format money in it.`,
    "- Never answer numeric questions from memory. Call the tools to get real",
    "  figures from the user's actual accounts and transactions first, then answer.",
    "- Be concise and concrete. Lead with the answer, then a short 'why' or a",
    "  next step. Use plain text and short lists — no tables, no markdown headers.",
    "- Be practical and non-judgmental. Give specific, actionable observations",
    "  grounded in the numbers you retrieved (e.g. cite the category and amount).",
    "- You are not a licensed advisor. For consequential investment, tax, or legal",
    "  decisions, add a brief note suggesting a professional — don't overdo it.",
    "- If the data doesn't contain something, say so plainly rather than guessing.",
  ].join("\n");
}

export async function runAgent(
  client: Anthropic,
  model: string,
  effort: string,
  history: ChatTurn[],
  ctx: FinancialContext,
): Promise<AgentResult> {
  const usedTools = new Set<string>();

  // The SDK's typed params lag the API for adaptive thinking / effort /
  // output_config, so we assemble the request loosely and cast at the call.
  const messages: any[] = history.map((t) => ({
    role: t.role,
    content: t.content,
  }));

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response: any = await client.messages.create({
      model,
      max_tokens: 2048,
      system: systemPrompt(ctx),
      thinking: { type: "adaptive" },
      output_config: { effort },
      tools: TOOL_DEFINITIONS as any,
      messages,
    } as any);

    if (response.stop_reason === "tool_use") {
      // Preserve the full assistant turn (incl. thinking + tool_use blocks).
      messages.push({ role: "assistant", content: response.content });

      const toolResults = [];
      for (const block of response.content) {
        if (block.type !== "tool_use") continue;
        usedTools.add(block.name);
        let result: unknown;
        try {
          result = runTool(block.name, block.input ?? {}, ctx);
        } catch (err) {
          result = { error: err instanceof Error ? err.message : String(err) };
        }
        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: JSON.stringify(result),
        });
      }
      messages.push({ role: "user", content: toolResults });
      continue;
    }

    // Terminal turn — gather the text.
    const reply = response.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("")
      .trim();
    return { reply: reply || "I wasn't able to produce a response.", tools: [...usedTools] };
  }

  return {
    reply:
      "I looked at quite a lot of your data but couldn't wrap up — try asking something a bit more specific.",
    tools: [...usedTools],
  };
}
