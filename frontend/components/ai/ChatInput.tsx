"use client";

import { useState, FormEvent } from "react";
import { ArrowUp } from "lucide-react";

import { Button } from "@/components/ui/Button";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

// TODO: Add file/image attachment support
// TODO: Add voice input button
export default function ChatInput({
  onSend,
  disabled = false,
  placeholder = "Ask about your portfolio...",
}: ChatInputProps) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-panel flex items-end gap-1.5 rounded-[24px] p-2"
    >
      <textarea
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e as unknown as FormEvent);
          }
        }}
        placeholder={placeholder}
        disabled={disabled}
        className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-1.5 py-1 text-sm leading-5 text-white placeholder:text-slate-500 outline-none disabled:cursor-not-allowed"
      />
      <Button
        type="submit"
        disabled={disabled || !value.trim()}
        size="icon-sm"
        aria-label="Send message"
      >
        <ArrowUp className="size-4" />
      </Button>
    </form>
  );
}
