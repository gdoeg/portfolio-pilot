"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

import ChatMessage from "@/components/ai/ChatMessage";
import ChatInput from "@/components/ai/ChatInput";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { FadeIn } from "@/components/ui/motion";
import { ai, portfolios } from "@/lib/apiClient";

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
      "Hi! I'm your AI investing copilot. Ask me anything about your portfolio — risk, allocation, whether to buy, or anything else.",
    timestamp: "now",
  },
];

const SUGGESTED_PROMPTS = [
  "Analyze my portfolio",
  "What's my risk level?",
  "Should I buy more tech stocks?",
  "How diversified am I?",
];

function formatTimestamp(timestamp: string) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [isLoading, setIsLoading] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  useEffect(() => {
    let isActive = true;

    async function loadConversationHistory() {
      try {
        const history = await ai.getConversationHistory();
        if (!isActive) {
          return;
        }

        if (history.messages.length === 0) {
          setMessages(INITIAL_MESSAGES);
          return;
        }

        setMessages(
          history.messages.map((message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
            timestamp: formatTimestamp(message.created_at),
          }))
        );
      } catch {
        if (isActive) {
          setMessages(INITIAL_MESSAGES);
        }
      } finally {
        if (isActive) {
          setIsHydrating(false);
        }
      }
    }

    void loadConversationHistory();

    return () => {
      isActive = false;
    };
  }, []);

  async function handleSend(content: string) {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date().toLocaleTimeString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      // Fetch portfolio list, then get performance for the first portfolio
      const portfolioList = await portfolios.list();
      let portfolioPayload = {
        total_value: 0,
        total_unrealized_gain_loss: 0,
        daily_change_percent: null as number | null,
        top_holdings: [] as { symbol: string; weight: number }[],
        allocation: {} as Record<string, number>,
      };

      if (portfolioList.length > 0) {
        const perf = await portfolios.getPerformance(portfolioList[0].id);
        const totalValue = perf.totals.total_current_value ?? perf.totals.total_invested;
        const holdings = perf.holdings.filter((h) => h.current_value !== null);
        const topHoldings = holdings
          .map((h) => ({
            symbol: h.symbol,
            weight: totalValue > 0 ? (h.current_value ?? 0) / totalValue : 0,
          }))
          .slice(0, 5);
        const allocation = Object.fromEntries(
          holdings.map((h) => [h.symbol, totalValue > 0 ? (h.current_value ?? 0) / totalValue : 0])
        );

        portfolioPayload = {
          total_value: totalValue,
          total_unrealized_gain_loss: perf.totals.total_unrealized_gain_loss ?? 0,
          daily_change_percent: null,
          top_holdings: topHoldings,
          allocation,
        };
      }

      const result = await ai.analyze({ question: content, portfolio: portfolioPayload });
      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: result.response,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to get a response. Please try again.";
      const errorMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `Sorry, something went wrong: ${message}`,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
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

      <Card className="glass-panel-strong flex h-125 flex-col overflow-hidden" glow>
        <CardHeader className="border-b border-white/10 pb-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <CardTitle>Conversation</CardTitle>
            <Badge variant="info">Live context</Badge>
          </div>
        </CardHeader>

        <CardContent className="flex min-h-0 flex-1 flex-col px-0 pb-0">
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-4">
            <div className="flex flex-col gap-3">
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
            {isHydrating && !isLoading && (
              <div className="text-sm text-slate-400">Loading conversation history...</div>
            )}
              <div ref={messagesEndRef} aria-hidden="true" />
            </div>
          </div>

          {messages.length <= 1 && !isHydrating && (
            <div className="border-t border-white/10 px-4 py-3 sm:px-4">
              <p className="mb-2.5 text-xs uppercase tracking-[0.18em] text-slate-500">Suggested questions</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <Button key={p} onClick={() => handleSend(p)} variant="secondary" size="xs" disabled={isLoading}>
                    {p}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-white/10 p-3 sm:p-3">
            <ChatInput onSend={handleSend} disabled={isLoading || isHydrating} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
