import { and, asc, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import {
  apiErrorResponse,
  enforceRateLimit,
  parseJsonBody,
  RequestError,
} from "@/lib/api/request-guard";

const OWNER_COOKIE = "mayuron_owner";

const messageSchema = z.object({
  id: z.string().min(1).max(128),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().max(100_000),
  generativePayload: z.unknown().optional().nullable(),
});

const createSessionSchema = z.object({
  title: z.string().trim().min(1).max(120).optional().default("New session"),
  topic: z.string().trim().min(1).max(120).optional().default("General"),
});

const updateSessionSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(120),
  topic: z.string().trim().min(1).max(120).optional().default("General"),
  messages: z.array(messageSchema).max(250),
});

function requireDatabase() {
  if (!db) {
    throw new RequestError(
      "Durable session storage is not configured. Set DATABASE_URL and run the database migration.",
      503
    );
  }
  return db;
}

async function ownerForRequest(request: NextRequest) {
  const database = requireDatabase();
  const cookieValue = request.cookies.get(OWNER_COOKIE)?.value;
  const parsedCookie = z.string().uuid().safeParse(cookieValue);
  const deviceKey = parsedCookie.success ? parsedCookie.data : crypto.randomUUID();

  let [owner] = await database
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.deviceKey, deviceKey))
    .limit(1);

  if (!owner) {
    [owner] = await database
      .insert(schema.users)
      .values({ deviceKey })
      .onConflictDoNothing({ target: schema.users.deviceKey })
      .returning({ id: schema.users.id });

    if (!owner) {
      [owner] = await database
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(eq(schema.users.deviceKey, deviceKey))
        .limit(1);
    }
  }

  if (!owner) throw new RequestError("Could not initialize the learning profile.", 500);
  return { database, ownerId: owner.id, deviceKey, shouldSetCookie: !parsedCookie.success };
}

function withOwnerCookie<T>(response: NextResponse<T>, deviceKey: string, shouldSetCookie: boolean) {
  if (shouldSetCookie) {
    response.cookies.set(OWNER_COOKIE, deviceKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  }
  return response;
}

export async function GET(request: NextRequest) {
  try {
    enforceRateLimit(request, "sessions-read", { limit: 120, windowMs: 60_000 });
    if (!db) {
      return NextResponse.json({ mode: "local", sessions: [] });
    }
    const { database, ownerId, deviceKey, shouldSetCookie } = await ownerForRequest(request);
    const sessionRows = await database
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.userId, ownerId))
      .orderBy(desc(schema.sessions.updatedAt));

    const result = await Promise.all(
      sessionRows.map(async (session) => {
        const messageRows = await database
          .select()
          .from(schema.messages)
          .where(eq(schema.messages.sessionId, session.id))
          .orderBy(asc(schema.messages.createdAt));

        return {
          id: session.id,
          title: session.title,
          topic: session.topic,
          createdAt: session.createdAt.toISOString(),
          updatedAt: session.updatedAt.toISOString(),
          messages: messageRows.map((message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
            generativePayload: message.generativePayload,
            createdAt: message.createdAt.toISOString(),
          })),
        };
      })
    );

    return withOwnerCookie(NextResponse.json({ sessions: result }), deviceKey, shouldSetCookie);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    enforceRateLimit(request, "sessions-write", { limit: 30, windowMs: 60_000 });
    const input = await parseJsonBody(request, createSessionSchema, 4_000);
    const { database, ownerId, deviceKey, shouldSetCookie } = await ownerForRequest(request);
    const [session] = await database
      .insert(schema.sessions)
      .values({ userId: ownerId, title: input.title, topic: input.topic })
      .returning();

    return withOwnerCookie(
      NextResponse.json(
        {
          session: {
            ...session,
            createdAt: session.createdAt.toISOString(),
            updatedAt: session.updatedAt.toISOString(),
            messages: [],
          },
        },
        { status: 201 }
      ),
      deviceKey,
      shouldSetCookie
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    enforceRateLimit(request, "sessions-write", { limit: 60, windowMs: 60_000 });
    const input = await parseJsonBody(request, updateSessionSchema, 512_000);
    const { database, ownerId, deviceKey, shouldSetCookie } = await ownerForRequest(request);

    const [ownedSession] = await database
      .select({ id: schema.sessions.id })
      .from(schema.sessions)
      .where(and(eq(schema.sessions.id, input.id), eq(schema.sessions.userId, ownerId)))
      .limit(1);

    if (!ownedSession) throw new RequestError("Session not found.", 404);

    await database.transaction(async (transaction) => {
      await transaction
        .update(schema.sessions)
        .set({ title: input.title, topic: input.topic, updatedAt: new Date() })
        .where(eq(schema.sessions.id, input.id));
      await transaction.delete(schema.messages).where(eq(schema.messages.sessionId, input.id));
      if (input.messages.length > 0) {
        await transaction.insert(schema.messages).values(
          input.messages.map((message) => ({
            id: message.id,
            sessionId: input.id,
            role: message.role,
            content: message.content,
            generativePayload: message.generativePayload ?? null,
          }))
        );
      }
    });

    return withOwnerCookie(NextResponse.json({ saved: true }), deviceKey, shouldSetCookie);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    enforceRateLimit(request, "sessions-write", { limit: 30, windowMs: 60_000 });
    const sessionId = z.string().uuid().safeParse(request.nextUrl.searchParams.get("id"));
    if (!sessionId.success) throw new RequestError("A valid session id is required.", 400);
    const { database, ownerId, deviceKey, shouldSetCookie } = await ownerForRequest(request);
    await database
      .delete(schema.sessions)
      .where(and(eq(schema.sessions.id, sessionId.data), eq(schema.sessions.userId, ownerId)));

    return withOwnerCookie(NextResponse.json({ deleted: true }), deviceKey, shouldSetCookie);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
