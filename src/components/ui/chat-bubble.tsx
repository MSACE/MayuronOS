import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import { Message } from "@/hooks/use-chat-stream";
import {
  Volume2,
  VolumeX,
  Copy,
  Check,
  GitBranch,
  Terminal,
  HelpCircle,
  Layers,
  Box,
  Scale,
} from "lucide-react";
import { useState } from "react";
import { GenerativeComponentRegistry } from "@/components/generative/registry";

interface ChatBubbleProps {
  message: Message;
  isStreaming?: boolean;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
  topicHint?: string;
  onPivotPrompt?: (prompt: string) => void;
}

function CodeBlock({ language, code }: { language?: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 overflow-hidden border border-white/[0.08] bg-black/60">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.06] bg-white/[0.02]">
        <span className="font-mono text-[11px] text-zinc-400 uppercase tracking-wider font-semibold">
          {language || "code"}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-white" />
              <span>COPIED</span>
            </>
          ) : (
            <>
              <Copy className="size-3.5" />
              <span>COPY</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto font-mono text-[14px] leading-relaxed text-zinc-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function ChatBubble({
  message,
  isStreaming,
  onSpeak,
  isSpeaking,
  topicHint,
  onPivotPrompt,
}: ChatBubbleProps) {
  const isUser = message.role === "user";

  const derivedTopic = (
    topicHint ||
    message.content
      .replace(/[#*`]/g, "")
      .split("\n")[0]
      .slice(0, 90)
  ).trim();

  return (
    <div
      className={`flex w-full py-4 transition-all ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {/* Floating Frameless Non-Box Message Surface */}
      <div
        className={`w-full transition-all ${
          isUser
            ? "max-w-xl pb-4 text-white ml-auto border-b border-white/[0.08]"
            : "max-w-3xl pb-6 text-white border-b border-white/[0.08]"
        }`}
      >
        {/* Header Metadata Ribbon */}
        <div className="flex items-center justify-between pb-2.5 mb-2.5">
          <div className="flex items-center gap-2.5">
            <span className={isUser ? "nothing-dot-white" : "nothing-dot-red"} />
            <span className="font-ndot text-[11px] uppercase tracking-[0.15em] text-zinc-400 font-semibold">
              {isUser ? "USER // INPUT" : "MAYURON // RESPONSE"}
            </span>

            {/* Text-to-Speech Button */}
            {!isUser && onSpeak && message.content && (
              <button
                onClick={() => onSpeak(message.content)}
                className={`flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  isSpeaking
                    ? "text-white font-bold"
                    : "text-zinc-500 hover:text-white"
                }`}
                title="Read aloud"
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="size-3 text-white" />
                    <span>AUDIO [LIVE]</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="size-3" />
                    <span>PLAY</span>
                  </>
                )}
              </button>
            )}
          </div>

          {isStreaming && !isUser && (
            <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-widest text-zinc-300 px-2 py-0.5 border border-white/20 bg-white/5">
              <span className="inline-block size-1.5 rounded-full bg-white animate-ping" />
              <span>SYNTHESIZING</span>
            </div>
          )}
        </div>

        {/* Message Content Rendered Cleanly with Bricolage Grotesque & Enhanced Font Size */}
        {message.content && (
          <div className="font-bricolage text-[16px] sm:text-[17.5px] font-normal leading-[1.8] text-zinc-100">
            {isUser ? (
              <p className="whitespace-pre-wrap font-bricolage text-[16.5px] sm:text-[18px] text-zinc-100 leading-relaxed">
                {message.content}
              </p>
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => (
                    <h2 className="font-bricolage text-[21px] sm:text-[24px] font-bold text-white mt-5 mb-2.5 tracking-wide uppercase">
                      {children}
                    </h2>
                  ),
                  h2: ({ children }) => (
                    <h3 className="font-bricolage text-[18px] sm:text-[21px] font-bold text-white mt-4 mb-2 tracking-wide">
                      {children}
                    </h3>
                  ),
                  h3: ({ children }) => (
                    <h4 className="font-bricolage text-[16px] sm:text-[18px] font-bold text-white mt-3.5 mb-1.5">
                      {children}
                    </h4>
                  ),
                  p: ({ children }) => (
                    <p className="mb-3.5 leading-[1.8] text-zinc-100 last:mb-0 font-bricolage text-[16px] sm:text-[17.5px]">
                      {children}
                    </p>
                  ),
                  ul: ({ children }) => (
                    <ul className="space-y-2 my-2.5 pl-5 list-disc marker:text-zinc-500 text-zinc-100 font-bricolage text-[16px] sm:text-[17px] leading-[1.8]">
                      {children}
                    </ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="space-y-2 my-2.5 pl-5 list-decimal marker:text-zinc-500 text-zinc-100 font-bricolage text-[16px] sm:text-[17px] leading-[1.8]">
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => <li className="leading-[1.8]">{children}</li>,
                  strong: ({ children }) => (
                    <strong className="font-bold text-white">{children}</strong>
                  ),
                  hr: () => <hr className="my-5 border-white/[0.08]" />,
                  table: ({ children }) => (
                    <div className="my-4 overflow-x-auto">
                      <table className="w-full text-left font-bricolage text-[15px] sm:text-[16px] text-zinc-200 border-collapse border-b border-white/10">
                        {children}
                      </table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="font-bricolage font-bold text-white py-2.5 px-3.5 border-b border-white/15 bg-white/[0.02] uppercase tracking-wider text-[12px]">
                      {children}
                    </th>
                  ),
                  td: ({ children }) => (
                    <td className="py-2.5 px-3.5 border-b border-white/[0.06] text-zinc-300">
                      {children}
                    </td>
                  ),
                  code({ className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    const isInline = !match && !String(children).includes("\n");

                    if (isInline) {
                      return (
                        <code
                          className="font-mono text-[13.5px] text-zinc-100 bg-white/10 px-1.5 py-0.5 border border-white/15"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    }

                    return (
                      <CodeBlock
                        language={match ? match[1] : undefined}
                        code={String(children).replace(/\n$/, "")}
                      />
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}

            {isStreaming && !isUser && !message.generativePayload && (
              <span className="inline-block w-1.5 h-4 ml-1.5 bg-white animate-pulse translate-y-0.5" />
            )}
          </div>
        )}

        {/* Generative UI Component Render */}
        {message.generativePayload && (
          <div className="mt-5 pt-3 animate-in fade-in duration-300">
            <GenerativeComponentRegistry
              componentType={message.generativePayload.componentType}
              props={message.generativePayload.props}
            />
          </div>
        )}

        {/* 1-Click Contextual Learning Pivots (Fluidic Action Strip) */}
        {!isUser && !isStreaming && message.content && onPivotPrompt && derivedTopic && (
          <div className="mt-5 pt-3 border-t border-white/[0.05] flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              Next step:
            </span>
            <button
              type="button"
              onClick={() =>
                onPivotPrompt(
                  `Create an interactive step-by-step concept-diagram for: ${derivedTopic}`
                )
              }
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              <GitBranch className="size-3 text-[#00C3FF]" />
              <span>Flow Map</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onPivotPrompt(
                  `Build a runnable interactive code-sandbox exercise for: ${derivedTopic}`
                )
              }
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              <Terminal className="size-3 text-[#49F112]" />
              <span>Code Lab</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onPivotPrompt(
                  `Quiz me with 3 progressive questions on: ${derivedTopic}`
                )
              }
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              <HelpCircle className="size-3 text-[#FFE600]" />
              <span>Quiz Me</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onPivotPrompt(
                  `Create a 3-card spaced-repetition active recall deck for: ${derivedTopic}`
                )
              }
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              <Layers className="size-3 text-[#A855F7]" />
              <span>Recall Deck</span>
            </button>

            <Link
              href={`/visualize?q=${encodeURIComponent(derivedTopic)}`}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              <Box className="size-3 text-cyan-300" />
              <span>3D Model →</span>
            </Link>

            <Link
              href={`/swarm?q=${encodeURIComponent(`Architectural tradeoffs and production considerations for ${derivedTopic}`)}`}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              <Scale className="size-3 text-zinc-300" />
              <span>Tradeoffs →</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
