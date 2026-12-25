"use client";

import { useRef, useEffect } from "react";
import { ArrowUp, Square, Mic } from "lucide-react";

interface ChatInputProps {
  input: string;
  handleInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading: boolean;
  stop?: () => void;
  placeholder?: string;
  onVoiceToggle?: () => void;
  isListening?: boolean;
}

export function ChatInput({
  input,
  handleInputChange,
  handleSubmit,
  isLoading,
  stop,
  placeholder = "Ask a technical question…",
  onVoiceToggle,
  isListening = false,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        180
      )}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        const form = e.currentTarget.form;
        if (form) form.requestSubmit();
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full gap-4">
      <form
        onSubmit={handleSubmit}
        className="relative flex w-full flex-col bg-transparent py-2 border-b border-white/15 focus-within:border-white/60 transition-all"
      >
        <div className="flex w-full items-center gap-3 px-1">
          {/* Center Input Textarea */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            className="flex-1 resize-none bg-transparent py-2 font-bricolage text-[16.5px] sm:text-[18px] font-normal leading-relaxed text-white placeholder:text-zinc-500 placeholder:font-normal focus:outline-none disabled:opacity-50 max-h-40"
          />

          <div className="flex items-center gap-3 shrink-0">
            {onVoiceToggle && (
              <button
                type="button"
                onClick={onVoiceToggle}
                className={`grid size-8 place-items-center transition-colors ${
                  isListening ? "text-[#E60000] animate-pulse" : "text-zinc-500 hover:text-white"
                }`}
                title={isListening ? "Stop voice input" : "Start voice input"}
              >
                <Mic className="size-4" />
              </button>
            )}

            {/* Floating Action Send Button */}
            {isLoading ? (
              <button
                type="button"
                onClick={stop}
                aria-label="Stop generation"
                className="grid size-8 place-items-center text-white hover:text-zinc-300 transition-colors active:scale-95"
              >
                <Square className="size-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="grid size-8 place-items-center text-white disabled:opacity-20 hover:scale-110 active:scale-95 transition-all"
              >
                <ArrowUp className="size-4.5 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
