"use client";

import { useState } from "react";
import ChatMessage from "@/components/ai/ChatMessage";
import ChatInput from "@/components/ai/ChatInput";

// TODO: Replace with real API call via apiClient.ai.chat()
// TODO: Add streaming support (SSE / ReadableStream)

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: "0",
    role: "assistant",
    content:
      "Hi! I'm your AI portfolio assistant. Ask me anything about your holdings, performance, or investment strategy.",
    timestamp: "now",
  },
];

const SUGGESTED_PROMPTS = [
  "What is my best performing asset this month?",
  "How diversified is my Growth Portfolio?",
  "Should I rebalance my portfolio?",
  "Summarize my total exposure to tech stocks",
];

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSend(content: string) {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date().toLocaleTimeString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    // TODO: Replace with real API call
    await new Promise((r) => setTimeout(r, 1200));
    const assistantMsg: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      content:
        "This is a placeholder response. Connect this to POST /api/ai/chat to get real AI-powered answers about your portfolio.",
      timestamp: new Date().toLocaleTimeString(),
    };
    setMessages((prev) => [...prev, assistantMsg]);
    setIsLoading(false);
  }

  return (
<<<<<<< Updated upstream
      <div className="flex flex-1 flex-col gap-3 sm:gap-3">
        <FadeIn>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-sky-100 backdrop-blur-xl">
              <Sparkles className="size-3.5 text-violet-300" />
              AI copiloting
            </div>
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-2xl">AI Assistant</h1>
            <p className="mt-2 text-base leading-5 text-slate-400 sm:text-base">
              Ask portfolio questions in plain English and get fast, grounded guidance.
            </p>
          </div>
        </div>
      </FadeIn>
=======
    <div className="flex h-full flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Assistant</h1>
        <p className="mt-1 text-sm text-slate-400">
          Ask questions about your portfolio in plain English
        </p>
      </div>
>>>>>>> Stashed changes

      {/* Chat area */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#1e2d45] bg-[#0f1829]">
        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m) => (
            <ChatMessage
              key={m.id}
              role={m.role}
              content={m.content}
              timestamp={m.timestamp}
            />
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span className="animate-pulse">●</span>
              <span className="animate-pulse delay-75">●</span>
              <span className="animate-pulse delay-150">●</span>
            </div>
          )}
        </div>

        {/* Suggested prompts */}
        {messages.length <= 1 && (
          <div className="border-t border-[#1e2d45] px-5 py-3">
            <p className="mb-2 text-xs text-slate-500">Suggested questions</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => handleSend(p)}
                  className="rounded-full border border-[#1e2d45] px-3 py-1 text-xs text-slate-300 transition hover:border-emerald-400 hover:text-emerald-400"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="border-t border-[#1e2d45] p-4">
          <ChatInput onSend={handleSend} disabled={isLoading} />
        </div>
      </div>
    </div>
  );
}
