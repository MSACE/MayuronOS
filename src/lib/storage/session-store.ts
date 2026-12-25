"use client";

import type { Message } from "@/hooks/use-chat-stream";

export interface StoredSession {
  id: string;
  title: string;
  topic: string;
  messages: Message[];
  updatedAt: string;
  createdAt: string;
}

const LOCAL_STORAGE_KEY = "mayuron_development_sessions_v2";
let storageMode: "unknown" | "remote" | "local" = "unknown";

function readLocalSessions(): StoredSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]") as StoredSession[];
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeLocalSessions(sessions: StoredSession[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sessions));
  window.dispatchEvent(new CustomEvent("mayuron:progress-updated"));
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: string; mode?: string };
  if (!response.ok) throw new Error(body.error || `Session request failed (${response.status}).`);
  return body;
}

export const SessionStore = {
  async getSessions(): Promise<StoredSession[]> {
    if (storageMode === "local") {
      return readLocalSessions();
    }
    try {
      const body = await request<{ mode?: string; sessions: StoredSession[] }>("/api/sessions");
      if (body.mode === "local") {
        storageMode = "local";
        return readLocalSessions();
      }
      storageMode = "remote";
      return body.sessions;
    } catch {
      storageMode = "local";
      return readLocalSessions();
    }
  },

  async getSession(id: string): Promise<StoredSession | null> {
    return (await this.getSessions()).find((session) => session.id === id) || null;
  },

  async createSession(title = "New session", topic = "General"): Promise<StoredSession> {
    if (storageMode !== "local") {
      try {
        const body = await request<{ session: StoredSession }>("/api/sessions", {
          method: "POST",
          body: JSON.stringify({ title, topic }),
        });
        storageMode = "remote";
        return body.session;
      } catch {
        storageMode = "local";
      }
    }

    const now = new Date().toISOString();
    const session: StoredSession = {
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `sess-${Date.now()}`,
      title,
      topic,
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    writeLocalSessions([session, ...readLocalSessions()]);
    return session;
  },

  async saveSessionMessages(
    sessionId: string,
    messages: Message[],
    title = "New session",
    topic = "General"
  ): Promise<void> {
    if (storageMode !== "local") {
      try {
        await request<{ saved: true }>("/api/sessions", {
          method: "PUT",
          body: JSON.stringify({ id: sessionId, title, topic, messages }),
        });
        window.dispatchEvent(new CustomEvent("mayuron:progress-updated"));
        return;
      } catch {
        storageMode = "local";
      }
    }

    const sessions = readLocalSessions();
    const index = sessions.findIndex((session) => session.id === sessionId);
    const now = new Date().toISOString();
    if (index >= 0) {
      sessions[index] = { ...sessions[index], title, topic, messages, updatedAt: now };
      writeLocalSessions(sessions);
    } else {
      writeLocalSessions([
        { id: sessionId, title, topic, messages, createdAt: now, updatedAt: now },
        ...sessions,
      ]);
    }
  },

  async deleteSession(id: string): Promise<void> {
    if (storageMode !== "local") {
      try {
        await request<{ deleted: true }>(`/api/sessions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
        window.dispatchEvent(new CustomEvent("mayuron:progress-updated"));
        return;
      } catch {
        storageMode = "local";
      }
    }
    writeLocalSessions(readLocalSessions().filter((session) => session.id !== id));
  },
};
