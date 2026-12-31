"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  COMMON_MICHAEL_AI_QUESTIONS,
  MICHAEL_AI_FACES,
  getMichaelAiChatReply,
  setMichaelAiEmotionOnly,
  useMichaelAiState,
  type MichaelAiEmotion,
} from "@/app/_computerScreen/utils/michaelAiStore";

interface ChatMessage {
  id: number;
  sender: "user" | "ai";
  text: string;
  emotion?: MichaelAiEmotion;
}

const TYPING_DELAYS_MS = [850, 1050, 950, 1180] as const;

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 1,
    sender: "ai",
    text: "Hey! I'm MichaelAi. Ask me anything about Michael, his projects, work experience, or why you should totally hire him!",
    emotion: "happy",
  },
];

export default function MichaelAiChat() {
  const aiState = useMichaelAiState();
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const nextIdRef = useRef(2);
  const replyTimerRef = useRef<number | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isTyping]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
        replyTimerRef.current = null;
      }
    };
  }, []);

  const sendQuestion = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: nextIdRef.current++,
      sender: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setIsTyping(true);

    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
    }

    const delayMs = TYPING_DELAYS_MS[nextIdRef.current % TYPING_DELAYS_MS.length];
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      const reply = getMichaelAiChatReply(text);
      setMessages((prev) => [
        ...prev,
        {
          id: nextIdRef.current++,
          sender: "ai",
          text: reply.text,
          emotion: reply.emotion,
        },
      ]);
      setIsTyping(false);
      setMichaelAiEmotionOnly(reply.emotion);
    }, delayMs);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(draft);
  };

  return (
    <div className="flex flex-col w-full h-full min-h-0 bg-[#ece9d8] text-black os-font-tahoma">
      {/* Classic Windows XP Messenger Header */}
      <div
        className="flex items-center gap-2.5 px-3 py-2 border-b border-[#003c74] text-white shrink-0"
        style={{
          background:
            "linear-gradient(180deg, #0a246a 0%, #245edb 52%, #3b77d8 100%)",
        }}
      >
        <div className="relative shrink-0 w-9 h-9 rounded-[3px] bg-[#dbeafe] border border-white/80 flex items-center justify-center overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.2)]">
          <img
            src={aiState.faceSrc}
            alt="MichaelAi avatar"
            draggable={false}
            className="w-8 h-8 object-contain select-none pointer-events-none"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full bg-[#22c55e] border border-white"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold leading-tight truncate [text-shadow:1px_1px_0_rgba(0,0,0,0.45)]">
            MichaelAi
          </div>
          <div className="text-[10px] text-[#dbeafe] truncate">
            Online — Virtual Portfolio Assistant
          </div>
        </div>
        <span className="shrink-0 px-1.5 py-0.5 rounded-[2px] bg-black/35 border border-white/40 font-mono text-[9px] text-yellow-200">
          [{aiState.emotion}]
        </span>
      </div>

      {/* Scrollable conversation history */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-retro bg-white win98-inset m-2 mb-1.5 p-2.5 space-y-2.5">
        {messages.map((msg) => {
          if (msg.sender === "user") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[82%] rounded-[4px] bg-[#1e62d0] border border-[#0b3e96] px-2.5 py-1.5 text-[12px] leading-snug text-white shadow-[1px_1px_0_rgba(0,0,0,0.18)] whitespace-pre-line break-words">
                  {msg.text}
                </div>
              </div>
            );
          }

          const avatarSrc =
            MICHAEL_AI_FACES[msg.emotion ?? "neutral"][0] ?? aiState.faceSrc;
          return (
            <div key={msg.id} className="flex items-start gap-2">
              <img
                src={avatarSrc}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="w-7 h-7 object-contain shrink-0 mt-0.5 select-none pointer-events-none"
              />
              <div className="min-w-0 max-w-[82%] space-y-0.5">
                <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                  <span className="font-bold text-[#003c74]">MichaelAi</span>
                  {msg.emotion && (
                    <span className="font-mono text-[9px] text-zinc-400">
                      [{msg.emotion}]
                    </span>
                  )}
                </div>
                <div className="rounded-[4px] bg-[#ffffe8] border border-[#c8c09c] px-2.5 py-1.5 text-[12px] leading-snug text-[#111827] shadow-[1px_1px_0_rgba(0,0,0,0.08)] whitespace-pre-line break-words">
                  {msg.text}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator bubble */}
        {isTyping && (
          <div className="flex items-start gap-2" aria-label="MichaelAi is typing">
            <img
              src={aiState.faceSrc}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="w-7 h-7 object-contain shrink-0 mt-0.5 select-none pointer-events-none"
            />
            <div className="space-y-0.5">
              <div className="text-[10px] font-bold text-[#003c74]">
                MichaelAi is typing...
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#ffffe8] border border-[#c8c09c] px-3 py-2">
                <span className="michaelai-typing-dot w-1.5 h-1.5 rounded-full bg-[#3b77d8]" />
                <span
                  className="michaelai-typing-dot w-1.5 h-1.5 rounded-full bg-[#3b77d8]"
                  style={{ animationDelay: "140ms" }}
                />
                <span
                  className="michaelai-typing-dot w-1.5 h-1.5 rounded-full bg-[#3b77d8]"
                  style={{ animationDelay: "280ms" }}
                />
              </div>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Quick-ask common questions */}
      <div className="px-2 pb-1.5 shrink-0">
        <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
          Quick Questions:
        </div>
        <div className="flex flex-wrap gap-1 max-h-[54px] overflow-y-auto scrollbar-retro">
          {COMMON_MICHAEL_AI_QUESTIONS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => sendQuestion(chip.query)}
              className="win98-bevel bg-[#f3f1e8] hover:bg-white active:bg-[#dedbd0] text-[#003c74] text-[10px] font-semibold px-2 py-0.5 cursor-pointer whitespace-nowrap"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Message input bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 p-2 pt-1 border-t border-[#aca899] bg-[#d4d0c8] shrink-0"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask MichaelAi a question..."
          aria-label="Message MichaelAi"
          className="flex-1 min-w-0 bg-white win98-inset px-2 py-1 text-[12px] text-black placeholder:text-zinc-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="win98-bevel bg-[#ece9d8] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold text-[11px] px-3 py-1 cursor-pointer shrink-0"
        >
          Send
        </button>
      </form>
    </div>
  );
}
