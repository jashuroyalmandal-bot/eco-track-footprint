import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import { ReliableImage } from './ReliableImage.tsx';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const STARTER_PROMPTS = [
  'What is driving most of my emissions?',
  'Suggest 3 easy food swaps to cut CO2e',
  'How can I stay under my daily budget?',
];

export function EcoChatbot({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const { metrics, budget, profile } = useEcoTrack();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_msg',
      role: 'assistant',
      content:
        'Hello! I am your EcoTrack Sustainability Assistant. Ask me about your current carbon footprint, budget progress, or practical ways to cut transportation, food, and home energy emissions.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          stats: {
            totalTodayKg: metrics.todayCo2Kg,
            totalWeeklyKg: metrics.weeklyCo2Kg,
            totalMonthlyKg: metrics.monthlyCo2Kg,
            dailyBudgetKg: budget.dailyBudgetKg,
            monthlyBudgetKg: budget.monthlyBudgetKg,
            region: profile.locationRegion,
            breakdown: metrics.breakdown,
          },
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Assistant could not respond.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data.reply,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach assistant.');
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    setErrorMsg(null);
    setMessages([
      {
        id: 'welcome_msg',
        role: 'assistant',
        content:
          'Chat cleared. Ask me anything about reducing your daily carbon emissions or hitting your monthly target.',
      },
    ]);
  };

  return (
    <>
      {/* Compact launcher button when closed */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium shadow-lg transition-colors"
          aria-label="Open EcoTrack Sustainability Chatbot"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="whitespace-nowrap">Eco Assistant</span>
        </button>
      )}

      {/* Slide-over Chatbot Panel */}
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35">
          <div className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col shadow-xl">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <ReliableImage
                  src="/src/assets/images/ecotrack_assistant_emblem_1797579160363.jpg"
                  alt="EcoTrack Assistant"
                  className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                  fallbackLabel="AI"
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 truncate">
                    EcoTrack Sustainability Chat
                  </h2>
                  <p className="text-xs text-slate-500 truncate font-mono-num">
                    Today {metrics.todayCo2Kg.toFixed(1)} kg · Budget {budget.dailyBudgetKg.toFixed(1)} kg
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={resetChat}
                  className="p-2 text-slate-500 hover:text-slate-900 rounded-lg transition-colors"
                  aria-label="Reset conversation"
                  title="New conversation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 rounded-lg transition-colors"
                  aria-label="Close chatbot"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAF9]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-emerald-800 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-600 inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                    <span>Thinking based on your carbon data...</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Starter Prompts */}
            <div className="px-4 py-2.5 border-t border-slate-100 bg-white flex flex-wrap gap-1.5 shrink-0">
              {STARTER_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => sendMessage(q)}
                  className="px-2.5 py-1 text-xs text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-4 border-t border-slate-200 bg-white flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your footprint or eco swaps..."
                maxLength={1000}
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2.5 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white rounded-lg transition-colors shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
