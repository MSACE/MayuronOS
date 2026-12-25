"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { GenerativePayload } from "@/components/generative/registry";

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  generativePayload?: GenerativePayload | null;
  createdAt?: Date;
}

interface UseChatStreamOptions {
  api?: string;
  initialMessages?: Message[];
}

/**
 * Intelligent Text-to-Quiz Parser:
 * Automatically extracts structured multiple-choice questions from streamed markdown text
 */
function parseQuizFromMarkdown(text: string, fallbackTopic: string) {
  const questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    level: number;
    levelLabel: string;
  }> = [];

  const rawBlocks = text.split(/(?:^|\n)(?:###?\s*|\*\*)?(?:Question\s*\d+|Q\d+)[:.*]*\s*/i);
  const blocks = rawBlocks.slice(1);

  if (blocks.length > 0) {
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i].trim();
      const lines = block.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
      if (lines.length < 2) continue;

      const optRegex = /^[A-D][).:]\s*(.+)/i;
      const qLines: string[] = [];
      const options: string[] = [];
      let explanation = "";

      for (const line of lines) {
        const optMatch = line.match(optRegex);
        if (optMatch) {
          options.push(optMatch[1].trim());
        } else if (line.match(/^(?:Explanation|Answer|Key Takeaway|Why)[:.]/i)) {
          explanation = line.replace(/^(?:Explanation|Answer|Key Takeaway|Why)[:.]/i, "").trim();
        } else if (options.length === 0) {
          qLines.push(line);
        }
      }

      const questionText = qLines.join(" ").replace(/\*\*/g, "").trim();
      if (questionText && options.length >= 2) {
        let correctIndex = (i + 1) % options.length;
        const ansMatch = block.match(/(?:Correct Answer|Answer|Key)[:.\s]*([A-D])/i);
        if (ansMatch) {
          const letter = ansMatch[1].toUpperCase();
          const foundIdx = ["A", "B", "C", "D"].indexOf(letter);
          if (foundIdx !== -1 && foundIdx < options.length) {
            correctIndex = foundIdx;
          }
        }

        questions.push({
          question: questionText,
          options: options.slice(0, 4),
          correctIndex,
          explanation:
            explanation ||
            `Architectural analysis for ${fallbackTopic}: Evaluates runtime isolation, latency tradeoffs, and failure modes.`,
          level: Math.min(i + 1, 3),
          levelLabel: i === 0 ? "Foundation" : i === 1 ? "Architecture" : "Deep Mastery",
        });
      }
    }
  }

  return questions;
}

/**
 * Fallback topic-specific Recall Card synthesizer if AI outputs markdown without __GEN_UI_PAYLOAD__
 */
function synthesizeTopicRecallCards(text: string, userPrompt: string) {
  const cleanTopic = userPrompt
    .replace(/\b(create|make|build|generate|a|an|for|on|about|spaced|repetition|flashcard|flashcards|active|recall|deck|cards|memorize|revise|revision|3-card)\b/gi, "")
    .trim() || "Concept Mastery";

  const bullets = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^[-*•]\s+/.test(l) || /^\d+[.)]\s+/.test(l))
    .map((l) => l.replace(/^([-*•]|\d+[.)])\s+/, "").replace(/\*\*/g, "").trim())
    .filter((l) => l.length > 24);

  if (bullets.length === 0) return [];

  return bullets.slice(0, 4).map((line, idx) => {
    const colonIdx = line.indexOf(":");
    const concept =
      colonIdx > 3 && colonIdx < 48
        ? line.slice(0, colonIdx).trim()
        : `${cleanTopic} • Key Mechanism ${idx + 1}`;
    const answer = colonIdx > 3 && colonIdx < 48 ? line.slice(colonIdx + 1).trim() : line;

    return {
      id: `sr-${Date.now()}-${idx}`,
      concept,
      category: cleanTopic,
      difficultyTier: (idx === 0 ? "Foundation" : idx === 1 ? "Building" : "Deepening") as
        | "Foundation"
        | "Building"
        | "Deepening",
      question: `Explain how ${concept} works in ${cleanTopic} and why it matters in practice.`,
      answer,
      socraticHint: `Recall the core boundary or tradeoff associated with ${concept}.`,
      clozeTokens: answer
        .split(/\s+/)
        .filter((w) => w.length > 6)
        .slice(0, 3),
    };
  });
}

export function useChatStream({
  api = "/api/chat",
  initialMessages = [],
}: UseChatStreamOptions = {}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const messagesRef = useRef<Message[]>(initialMessages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setInput(e.target.value);
    },
    []
  );

  const stop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  }, []);

  const append = useCallback(
    async (
      userMessage: { role: "user" | "assistant"; content: string },
      options?: { difficultyModifier?: string }
    ) => {
      const userMsg: Message = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        role: userMessage.role,
        content: userMessage.content,
        createdAt: new Date(),
      };

      const assistantMsgId = `asst-${Date.now()}`;
      const assistantPlaceholder: Message = {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        generativePayload: null,
        createdAt: new Date(),
      };

      const updatedMessages = [...messagesRef.current, userMsg];
      setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
      setIsLoading(true);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch(api, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: updatedMessages.map(({ role, content }) => ({
              role,
              content,
            })),
            difficultyModifier: options?.difficultyModifier,
          }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || `HTTP error! Status: ${response.status}`
          );
        }

        if (!response.body) {
          throw new Error("No response body received from stream.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let rawAccumulatedText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          rawAccumulatedText += chunk;

          let displayContent = rawAccumulatedText;
          let parsedPayload: GenerativePayload | null = null;

          const payloadStart = rawAccumulatedText.indexOf("__GEN_UI_PAYLOAD__");
          const payloadEnd = rawAccumulatedText.indexOf("__END_PAYLOAD__");

          if (payloadStart !== -1) {
            displayContent = rawAccumulatedText.substring(0, payloadStart).trim();

            const rawJsonSection =
              payloadEnd !== -1
                ? rawAccumulatedText.substring(payloadStart + 18, payloadEnd)
                : rawAccumulatedText.substring(payloadStart + 18);

            const firstBrace = rawJsonSection.indexOf("{");
            const lastBrace = rawJsonSection.lastIndexOf("}");

            if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
              const candidateJson = rawJsonSection.substring(firstBrace, lastBrace + 1);
              try {
                const parsed = JSON.parse(candidateJson);
                if (parsed && typeof parsed === "object" && parsed.componentType && parsed.props) {
                  parsedPayload = parsed;
                }
              } catch {
                // Wait for remaining chunks to complete valid JSON
              }
            }
          }

          const lastUserText = userMessage.content || "";
          const is3DRequest = Boolean(
            lastUserText.match(/\b(3d|spatial|mesh|architecture\s*model|three\.?js|conduit)\b/i) &&
              !lastUserText.match(/\b(just code|only code|write a function in|solve in)\b/i)
          );

          const isMemoryRequest = Boolean(
            lastUserText.match(/\b(flashcard|flashcards|spaced[\s-]repetition|recall\s*deck|memory\s*card|revision|revise|anki|memorize)\b/i)
          );

          const isQuizRequest = Boolean(
            lastUserText.match(/\b(quiz|test\s*me|assessment|mcq|knowledge\s*check|evaluate\s*me)\b/i) ||
              displayContent.match(/(?:Question\s*\d+|Q\d+)[:.]/i)
          );

          const isCodeSandboxRequest = Boolean(
            lastUserText.match(/\b(sandbox|code\s*lab|run\s*code|execute|compiler|playground|interactive\s*editor|code\s*runner|test\s*cases?)\b/i)
          );

          // Fallback mounting ONLY if the AI didn't already stream a structured payload
          if (!parsedPayload && payloadStart === -1) {
            if (is3DRequest && rawAccumulatedText.length > 30) {
              parsedPayload = {
                componentType: "3d-system",
                props: {
                  title: `${lastUserText.slice(0, 48)} (3D Model)`,
                  topic: lastUserText,
                },
              };
            } else if (isQuizRequest && rawAccumulatedText.length > 40) {
              const parsedQuestions = parseQuizFromMarkdown(displayContent, lastUserText);
              if (parsedQuestions.length > 0) {
                const topicName =
                  lastUserText
                    .replace(/\b(quiz|me|on|about|test|assessment|questions|evaluate|with|3|progressive)\b/gi, "")
                    .trim() || "Technical Assessment";

                parsedPayload = {
                  componentType: "quiz",
                  props: {
                    title: `${topicName} Quiz`,
                    topic: topicName,
                    questions: parsedQuestions,
                  },
                };

                const introMatch = displayContent.split(/(?:^|\n)(?:###?\s*|\*\*)?(?:Question\s*1|Q1)[:.*]*/i);
                if (introMatch && introMatch[0].trim().length > 10) {
                  displayContent = introMatch[0].trim();
                } else {
                  displayContent = `Interactive Assessment: **${topicName}**`;
                }
              }
            } else if (isMemoryRequest && rawAccumulatedText.length > 80) {
              const synthesizedCards = synthesizeTopicRecallCards(displayContent, lastUserText);
              if (synthesizedCards.length > 0) {
                parsedPayload = {
                  componentType: "spaced-repetition",
                  props: {
                    deckTitle: `${lastUserText.slice(0, 42)} (Recall)`,
                    cards: synthesizedCards,
                  },
                };
              }
            } else {
              const codeBlockMatch = displayContent.match(/```([a-zA-Z0-9_#-]+)?\n([\s\S]+?)```/);
              if (codeBlockMatch && isCodeSandboxRequest) {
                const detectedLang = (codeBlockMatch[1] || "javascript").toLowerCase();
                const extractedCode = codeBlockMatch[2].trim();
                const timeMatch = displayContent.match(/Time(?:\sComplexity)?:?\s*(`?O\([^`\n]+\)`?)/i);
                const spaceMatch = displayContent.match(/Space(?:\sComplexity)?:?\s*(`?O\([^`\n]+\)`?)/i);

                if (extractedCode.length > 5) {
                  parsedPayload = {
                    componentType: "code-sandbox",
                    props: {
                      title: `${detectedLang.toUpperCase()} Interactive Lab`,
                      language: detectedLang,
                      initialCode: extractedCode,
                      complexity: timeMatch
                        ? {
                            time: timeMatch[1].replace(/`/g, "").trim(),
                            space: spaceMatch ? spaceMatch[1].replace(/`/g, "").trim() : undefined,
                          }
                        : undefined,
                    },
                  };
                }
              }
            }
          }

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    content: displayContent,
                    generativePayload: parsedPayload,
                  }
                : msg
            )
          );
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== "AbortError") {
          console.error("[useChatStream Error]:", err);
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    content: `⚠️ Error: ${err.message || "Failed to stream response from AI."}`,
                  }
                : msg
            )
          );
        }
      } finally {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    },
    [api]
  );

  const handleSubmit = useCallback(
    (e?: React.FormEvent<HTMLFormElement>, options?: { difficultyModifier?: string }) => {
      if (e) e.preventDefault();
      if (!input.trim() || isLoading) return;

      const userText = input.trim();
      setInput("");
      append({ role: "user", content: userText }, options);
    },
    [input, isLoading, append]
  );

  return {
    messages,
    setMessages,
    input,
    setInput,
    handleInputChange,
    handleSubmit,
    isLoading,
    stop,
    append,
  };
}
