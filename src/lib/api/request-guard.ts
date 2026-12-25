import { NextResponse } from "next/server";
import type { ZodType } from "zod";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const globalRateLimits = globalThis as unknown as {
  mayuronRateLimits?: Map<string, RateLimitEntry>;
};

const rateLimits = globalRateLimits.mayuronRateLimits ?? new Map<string, RateLimitEntry>();
globalRateLimits.mayuronRateLimits = rateLimits;

export class RequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown
  ) {
    super(message);
  }
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "local";
}

export function enforceRateLimit(
  request: Request,
  namespace: string,
  options: { limit: number; windowMs: number }
): void {
  const now = Date.now();
  const key = `${namespace}:${clientKey(request)}`;
  const current = rateLimits.get(key);

  if (!current || current.resetAt <= now) {
    rateLimits.set(key, { count: 1, resetAt: now + options.windowMs });
    return;
  }

  if (current.count >= options.limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    throw new RequestError(`Too many requests. Try again in ${retryAfterSeconds} seconds.`, 429, {
      retryAfterSeconds,
    });
  }

  current.count += 1;
}

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>,
  maxBytes = 64_000
): Promise<T> {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > maxBytes) {
    throw new RequestError("Request body is too large.", 413);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new RequestError("Request body must be valid JSON.", 400);
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    throw new RequestError("Request body is invalid.", 400, result.error.flatten());
  }

  return result.data;
}

export function apiErrorResponse(error: unknown): NextResponse {
  if (error instanceof RequestError) {
    return NextResponse.json(
      { error: error.message, details: error.details },
      {
        status: error.status,
        headers: error.status === 429 && typeof error.details === "object" && error.details
          ? { "Retry-After": String((error.details as { retryAfterSeconds?: number }).retryAfterSeconds || 1) }
          : undefined,
      }
    );
  }

  console.error("[API Error]", error);
  return NextResponse.json({ error: "The request could not be completed." }, { status: 500 });
}
