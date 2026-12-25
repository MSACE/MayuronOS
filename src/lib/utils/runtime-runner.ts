import { executeInBrowserWorker, executeRedisCliLocally } from "./worker-runtime";

export interface TestCase {
  input: string;
  expectedOutput: string;
  actualOutput?: string;
  passed?: boolean;
}

export interface ExecutionResult {
  output: string;
  exitCode: number;
  executionTimeMs: number;
  memoryUsedKb?: number;
  runtime?: string;
  isSimulated?: boolean;
  testCases?: TestCase[];
  complexity?: {
    time: string;
    space: string;
  };
}

interface ExecutionErrorBody {
  error?: string;
}

/**
 * Executes code using:
 * 1. Isolated Browser Web Worker for JavaScript / TypeScript (real in-browser runtime)
 * 2. Stateful Local Redis 7.2 Engine for Redis CLI commands
 * 3. Remote Piston Container (/api/execute-code) or honest AI Dry-Run Trace for Python, Go, Rust, C++, Java, SQL, Bash
 */
export async function executeCodeAsync(
  language: string,
  code: string,
  testCases?: TestCase[]
): Promise<ExecutionResult> {
  const norm = language.toLowerCase().trim();

  if (norm === "javascript" || norm === "js" || norm === "typescript" || norm === "ts") {
    return executeInBrowserWorker(norm, code, testCases);
  }

  if (norm === "redis") {
    return executeRedisCliLocally(code);
  }

  const response = await fetch("/api/execute-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language, code, testCases }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ExecutionErrorBody;
    throw new Error(body.error || `Code execution failed (${response.status}).`);
  }

  return (await response.json()) as ExecutionResult;
}
