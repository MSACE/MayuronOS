import { NextResponse } from "next/server";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { SwarmDebate } from "@/lib/ai/agent-swarm";
import { z } from "zod";
import { apiErrorResponse, enforceRateLimit, parseJsonBody } from "@/lib/api/request-guard";

export const maxDuration = 30;

const reviewRequestSchema = z.object({
  topic: z.string().trim().min(8).max(4_000),
});

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, "design-review", { limit: 10, windowMs: 60_000 });
    const { topic } = await parseJsonBody(req, reviewRequestSchema, 8_000);
    const cleanTopic = topic;
    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    const hasGemini = Boolean(geminiKey && !geminiKey.includes("your_") && geminiKey.trim() !== "");
    const hasGroq = Boolean(groqKey && !groqKey.includes("your_") && groqKey.trim() !== "");

    const prompt = `You are a practical software architecture review panel.
Debate the following real-world engineering challenge or architectural decision:
"${cleanTopic}"

Simulate a realistic, highly technical, and practical debate among 4 specialized engineers:
1. System design: Focuses on boundaries, scaling, consistency, state, and failure domains.
2. Performance: Focuses on latency, memory, connection pooling, serialization, and caching.
3. Security: Focuses on attack surfaces, injection, race conditions, session handling, replay attacks, and encryption.
4. Developer experience: Focuses on bundle size, loading behavior, operability, and implementation cost.

Then synthesize a final unified consensus blueprint.

Return ONLY a valid JSON object strictly matching this schema (no markdown fences, no extra text):
{
  "id": "live-debate",
  "topic": "${cleanTopic.replace(/"/g, '\\"')}",
  "consensusScore": 92,
  "status": "converged",
  "messages": [
    {
      "agentId": "architect-prime",
      "agentName": "System design",
      "agentRole": "Lead Systems Architect",
      "color": "#49F112",
      "stage": "Proposal",
      "content": "Realistic technical proposal with concrete mechanisms...",
      "timestamp": "0.2s"
    },
    {
      "agentId": "latency-zero",
      "agentName": "Performance",
      "agentRole": "Performance Engineer",
      "color": "#00C3FF",
      "stage": "Critique",
      "content": "Rigorous performance critique identifying memory/throughput bottlenecks...",
      "timestamp": "0.5s"
    },
    {
      "agentId": "secguard-alpha",
      "agentName": "Security",
      "agentRole": "Security Auditor",
      "color": "#A855F7",
      "stage": "Security Audit",
      "content": "Deep security critique on failure modes, auth flaws, or race conditions...",
      "timestamp": "0.8s"
    },
    {
      "agentId": "interface-omega",
      "agentName": "Developer experience",
      "agentRole": "Frontend & DX Engineer",
      "color": "#FFE600",
      "stage": "Consensus",
      "content": "Client and developer experience recommendation...",
      "timestamp": "1.1s"
    }
  ],
  "finalBlueprint": {
    "title": "Consensus Architecture Blueprint",
    "architectureSummary": "Concrete, actionable architectural conclusion explaining the recommended approach and why it wins.",
    "keyTradeoffs": [
      "Tradeoff 1: ...",
      "Tradeoff 2: ...",
      "Tradeoff 3: ..."
    ],
    "recommendedStack": [
      "Primary Tech 1",
      "Primary Tech 2",
      "Primary Tech 3",
      "Primary Tech 4"
    ]
  }
}`;

    let jsonResponseText = "";

    // 1. Try Gemini 3.6 Flash first
    if (hasGemini) {
      try {
        const result = await generateText({
          model: google("gemini-3.6-flash"),
          prompt,
          temperature: 0.3,
        });
        jsonResponseText = result.text;
      } catch (geminiErr) {
        console.warn("[Swarm Gemini Failover]:", geminiErr);
      }
    }

    // 2. Fallback to Groq Qwen
    if (!jsonResponseText && hasGroq) {
      try {
        const result = await generateText({
          model: groq("qwen/qwen3.6-27b"),
          prompt,
          temperature: 0.3,
        });
        jsonResponseText = result.text;
      } catch (groqErr) {
        console.warn("[Swarm Groq Failover]:", groqErr);
      }
    }

    // Parse JSON
    if (jsonResponseText) {
      const cleanJson = jsonResponseText.replace(/```json|```/g, "").trim();
      const parsed: SwarmDebate = JSON.parse(cleanJson);
      return NextResponse.json(parsed);
    }

    return NextResponse.json(
      { error: "Design review is unavailable because no model provider is configured." },
      { status: 503 }
    );
  } catch (err: unknown) {
    return apiErrorResponse(err);
  }
}
