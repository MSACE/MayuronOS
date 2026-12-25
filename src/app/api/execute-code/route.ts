import { NextResponse } from "next/server";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { z } from "zod";
import {
  apiErrorResponse,
  enforceRateLimit,
  parseJsonBody,
  RequestError,
} from "@/lib/api/request-guard";

export const maxDuration = 30;

const testCaseSchema = z.object({
  input: z.string().max(8_000),
  expectedOutput: z.string().max(8_000),
});

const executionSchema = z.object({
  language: z.string().trim().min(1).max(32),
  code: z.string().min(1).max(50_000),
  stdin: z.string().max(8_000).optional().default(""),
  testCases: z.array(testCaseSchema).max(12).optional().default([]),
});

const languageAliases: Record<string, { language: string; fileName: string }> = {
  javascript: { language: "javascript", fileName: "main.js" },
  js: { language: "javascript", fileName: "main.js" },
  typescript: { language: "typescript", fileName: "main.ts" },
  ts: { language: "typescript", fileName: "main.ts" },
  python: { language: "python", fileName: "main.py" },
  py: { language: "python", fileName: "main.py" },
  java: { language: "java", fileName: "Main.java" },
  springboot: { language: "java", fileName: "Main.java" },
  c: { language: "c", fileName: "main.c" },
  cpp: { language: "c++", fileName: "main.cpp" },
  "c++": { language: "c++", fileName: "main.cpp" },
  rust: { language: "rust", fileName: "main.rs" },
  go: { language: "go", fileName: "main.go" },
  sql: { language: "sqlite3", fileName: "main.sql" },
  bash: { language: "bash", fileName: "main.sh" },
  sh: { language: "bash", fileName: "main.sh" },
};

interface PistonStage {
  stdout?: string;
  stderr?: string;
  output?: string;
  code?: number | null;
  signal?: string | null;
}

interface PistonResponse {
  language?: string;
  version?: string;
  compile?: PistonStage;
  run?: PistonStage;
  message?: string;
}

async function executeWithPiston(
  endpoint: string,
  apiKey: string | undefined,
  input: z.infer<typeof executionSchema>,
  stdin: string
): Promise<PistonResponse> {
  const selected = languageAliases[input.language.toLowerCase()];
  if (!selected) {
    throw new RequestError(`Unsupported language: ${input.language}`, 400);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        language: selected.language,
        version: "*",
        files: [{ name: selected.fileName, content: input.code }],
        stdin,
        compile_timeout: 10_000,
        run_timeout: 3_000,
        compile_memory_limit: 256_000_000,
        run_memory_limit: 128_000_000,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => ({}))) as PistonResponse;
    if (!response.ok) {
      throw new RequestError(payload.message || "The code runner rejected the request.", 502);
    }
    return payload;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new RequestError("Code execution timed out.", 504);
    }
    throw new RequestError("The code runner is unavailable.", 502);
  } finally {
    clearTimeout(timeout);
  }
}

function stageOutput(result: PistonResponse): { output: string; exitCode: number } {
  const compileOutput = result.compile?.output || result.compile?.stderr || result.compile?.stdout || "";
  const runOutput = result.run?.output || result.run?.stderr || result.run?.stdout || "";
  const output = [compileOutput, runOutput].filter(Boolean).join("\n").trim();
  return {
    output: output || "Program finished without output.",
    exitCode: result.run?.code ?? result.compile?.code ?? (result.run?.signal ? 1 : 0),
  };
}

async function traceExecutionWithAI(input: z.infer<typeof executionSchema>, startedAt: number) {
  const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const hasGemini = Boolean(geminiKey && !geminiKey.includes("your_") && geminiKey.trim() !== "");
  const hasGroq = Boolean(groqKey && !groqKey.includes("your_") && groqKey.trim() !== "");

  if (!hasGemini && !hasGroq) {
    throw new RequestError(
      "Remote code execution is not configured (set CODE_RUNNER_URL) and no AI key is available for dry-run tracing.",
      503
    );
  }

  const prompt = `Act as a deterministic ${input.language} compiler & runtime tracer.
Trace the exact stdout/stderr output and test case evaluations for this code:

\`\`\`${input.language}
${input.code}
\`\`\`

${input.stdin ? `Stdin:\n${input.stdin}\n` : ""}
${input.testCases.length > 0 ? `Test cases to evaluate:\n${JSON.stringify(input.testCases)}\n` : ""}

Return ONLY valid JSON matching:
{
  "output": "exact stdout/stderr lines or concise syntax error message",
  "exitCode": 0,
  "complexity": { "time": "O(...)", "space": "O(...)" },
  "testCases": [{ "input": "...", "expectedOutput": "...", "actualOutput": "...", "passed": true }]
}`;

  let text = "";
  if (hasGemini) {
    try {
      const res = await generateText({
        model: google("gemini-3.6-flash"),
        prompt,
        temperature: 0,
      });
      text = res.text;
    } catch {
      // Fall through
    }
  }
  if (!text && hasGroq) {
    try {
      const res = await generateText({
        model: groq("qwen/qwen3.6-27b"),
        prompt,
        temperature: 0,
      });
      text = res.text;
    } catch {
      // Fall through
    }
  }

  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last > first) {
    try {
      const parsed = JSON.parse(text.slice(first, last + 1)) as {
        output?: string;
        exitCode?: number;
        complexity?: { time: string; space: string };
        testCases?: Array<{ input: string; expectedOutput: string; actualOutput?: string; passed?: boolean }>;
      };
      return NextResponse.json({
        output: parsed.output || "Program traced with no output.",
        exitCode: typeof parsed.exitCode === "number" ? parsed.exitCode : 0,
        executionTimeMs: Math.max(1, Math.round(performance.now() - startedAt)),
        runtime: `${input.language} (AI Dry-Run Trace — set CODE_RUNNER_URL for live container)`,
        isSimulated: true,
        complexity: parsed.complexity,
        testCases: parsed.testCases && parsed.testCases.length > 0 ? parsed.testCases : undefined,
      });
    } catch {
      // Fall through to error
    }
  }

  throw new RequestError("Unable to trace code execution right now.", 502);
}

export async function POST(request: Request) {
  const startedAt = performance.now();

  try {
    enforceRateLimit(request, "execute-code", { limit: 12, windowMs: 60_000 });
    const input = await parseJsonBody(request, executionSchema, 64_000);
    const endpoint = process.env.CODE_RUNNER_URL?.trim();

    if (!endpoint) {
      return await traceExecutionWithAI(input, startedAt);
    }

    const primary = await executeWithPiston(
      endpoint,
      process.env.CODE_RUNNER_API_KEY,
      input,
      input.stdin
    );
    const primaryResult = stageOutput(primary);

    const testCases = [];
    for (const testCase of input.testCases) {
      const result = await executeWithPiston(
        endpoint,
        process.env.CODE_RUNNER_API_KEY,
        input,
        testCase.input
      );
      const evaluated = stageOutput(result);
      testCases.push({
        ...testCase,
        actualOutput: evaluated.output.trim(),
        passed: evaluated.exitCode === 0 && evaluated.output.trim() === testCase.expectedOutput.trim(),
      });
    }

    return NextResponse.json({
      ...primaryResult,
      executionTimeMs: Math.max(1, Math.round(performance.now() - startedAt)),
      testCases: testCases.length > 0 ? testCases : undefined,
      runtime: [primary.language, primary.version].filter(Boolean).join(" ") || undefined,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
