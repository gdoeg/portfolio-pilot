// TODO: Add copy-to-clipboard button and markdown rendering for AI responses
interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
}

export default function ChatMessage({ role, content, timestamp }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar */}
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          isUser ? "bg-emerald-500 text-white" : "bg-[#1e2d45] text-emerald-400"
        }`}
      >
        {isUser ? "You" : "AI"}
      </div>

      {/* Bubble */}
      <div
        className={`max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-emerald-500/10 text-slate-100"
            : "border border-[#1e2d45] bg-[#0f1829] text-slate-200"
        }`}
      >
        <p>{content}</p>
        {timestamp && (
          <p className="mt-1.5 text-right text-xs text-slate-500">{timestamp}</p>
        )}
      </div>
    </div>
  );
}
