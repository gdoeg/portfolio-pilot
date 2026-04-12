"use client";

import { motion } from "framer-motion";

// TODO: Add copy-to-clipboard button and markdown rendering for AI responses
interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
}

export default function ChatMessage({ role, content, timestamp }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold uppercase tracking-[0.14em] ${
          isUser
            ? "border-violet-300/20 bg-[linear-gradient(135deg,rgba(124,58,237,0.96),rgba(56,189,248,0.9))] text-white"
            : "border-white/10 bg-white/6 text-sky-100"
        }`}
      >
        {isUser ? "You" : "AI"}
      </div>

      <div
        className={`max-w-[80%] rounded-[24px] px-3.5 py-2 text-sm leading-5 shadow-[0_18px_50px_rgba(2,6,23,0.25)] backdrop-blur-xl ${
          isUser
            ? "border border-violet-300/12 bg-[linear-gradient(135deg,rgba(124,58,237,0.22),rgba(56,189,248,0.12))] text-slate-100"
            : "border border-white/10 bg-white/6 text-slate-200"
        }`}
      >
        <p className="whitespace-pre-wrap">{content}</p>
        {timestamp && (
          <p className="mt-1.5 text-right text-[11px] uppercase tracking-[0.18em] text-slate-500">{timestamp}</p>
        )}
      </div>
    </motion.div>
  );
}
