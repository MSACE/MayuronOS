import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { AI_CONFIG } from "@/lib/utils/constants";
import { z } from "zod";
import { apiErrorResponse, enforceRateLimit, parseJsonBody } from "@/lib/api/request-guard";

export const maxDuration = 30;

const chatRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant", "system"]),
    content: z.string().max(20_000),
  })).min(1).max(80),
  difficultyModifier: z.string().max(2_000).optional(),
});

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, "chat", { limit: 30, windowMs: 60_000 });
    const { messages, difficultyModifier } = await parseJsonBody(req, chatRequestSchema, 128_000);

    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;

    const hasGemini = Boolean(geminiKey && !geminiKey.includes("your_") && geminiKey.trim() !== "");
    const hasGroq = Boolean(groqKey && !groqKey.includes("your_") && groqKey.trim() !== "");

    // ─── Direct Dynamic AI System Prompt ──────────────────────────
    const systemPromptWithDifficulty = difficultyModifier
      ? `${AI_CONFIG.systemPrompt}\n\n${difficultyModifier}`
      : AI_CONFIG.systemPrompt;

    const candidates: { name: string; getStream: () => ReturnType<typeof streamText> }[] = [];
    if (hasGemini) {
      candidates.push({
        name: "Gemini 3.6 Flash",
        getStream: () =>
          streamText({
            model: google("gemini-3.6-flash"),
            system: systemPromptWithDifficulty,
            messages,
            temperature: AI_CONFIG.temperature,
          }),
      });
      candidates.push({
        name: "Gemini 3.7 Flash",
        getStream: () =>
          streamText({
            model: google("gemini-3.7-flash"),
            system: systemPromptWithDifficulty,
            messages,
            temperature: AI_CONFIG.temperature,
          }),
      });
    }
    if (hasGroq) {
      candidates.push({
        name: "Groq Qwen 3.6 27B",
        getStream: () =>
          streamText({
            model: groq("qwen/qwen3.6-27b"),
            system: systemPromptWithDifficulty,
            messages,
            temperature: AI_CONFIG.temperature,
          }),
      });
      candidates.push({
        name: "Groq Compound Mini",
        getStream: () =>
          streamText({
            model: groq("groq/compound-mini"),
            system: systemPromptWithDifficulty,
            messages,
            temperature: AI_CONFIG.temperature,
          }),
      });
    }

    const encoder = new TextEncoder();

    // ─── Real-Time Stream Delivery with Automatic Candidate Failover ──
    const stream = new ReadableStream({
      async start(controller) {
        let streamSuccess = false;

        for (const candidate of candidates) {
          try {
            const result = candidate.getStream();
            let hasYieldedAnyChunk = false;

            for await (const chunk of result.textStream) {
              hasYieldedAnyChunk = true;
              controller.enqueue(encoder.encode(chunk));
            }

            if (hasYieldedAnyChunk) {
              streamSuccess = true;
              break; // AI response streamed successfully!
            }
          } catch (err: unknown) {
            console.warn(
              `[AI Stream] Candidate ${candidate.name} error:`,
              err instanceof Error ? err.message : err
            );
          }
        }

        // Fallback message only if all external AI services are completely unreachable
        if (!streamSuccess) {
          const fallbackNotice = "Unable to connect to AI engine. Please check your network connection and API key configurations.";
          controller.enqueue(encoder.encode(fallbackNotice));
        }

        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error: unknown) {
    return apiErrorResponse(error);
  }
}
