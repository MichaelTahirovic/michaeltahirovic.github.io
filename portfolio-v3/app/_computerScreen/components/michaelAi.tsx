"use client";

import { useEffect } from "react";
import {
  BUBBLE_AUTO_DISMISS_MS,
  IDLE_PROMPT_MS,
  QUIET_IDLE_PROMPT_MS,
  dismissMichaelAiBubble,
  getMichaelAiState,
  notifyMichaelAiChatOpened,
  touchMichaelAiActivity,
  triggerMichaelAiIdlePrompt,
  useMichaelAiState,
  type MichaelAiEmotion,
} from "@/app/_computerScreen/utils/michaelAiStore";

interface MichaelAiProps {
  isVisible: boolean;
  isInteractionDisabled?: boolean;
  isChatOpen?: boolean;
  isTempleMode?: boolean;
  onOpenChat: () => void;
}

const HIGH_ENERGY_EMOTIONS = new Set<MichaelAiEmotion>([
  "angry",
  "shocked",
  "panicked",
]);

const EMOJI_ONLY_RE = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+$/u;

export default function MichaelAi({
  isVisible,
  isInteractionDisabled = false,
  isChatOpen = false,
  isTempleMode = false,
  onOpenChat,
}: MichaelAiProps) {
  const aiState = useMichaelAiState();
  const { emotion, faceSrc, message, messageId } = aiState;

  // Auto-dismiss speech bubble naturally after 6 seconds
  useEffect(() => {
    if (!message || !isVisible) return;
    const timer = window.setTimeout(() => {
      dismissMichaelAiBubble(false);
    }, BUBBLE_AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [message, messageId, isVisible]);

  // Reset idle clock on pointer/key activity & trigger idle suggestion after 15s (45s in quiet mode)
  useEffect(() => {
    if (!isVisible) return;

    // Start the 15s idle timer fresh when MichaelAi first becomes visible (after WelcomePopup)
    touchMichaelAiActivity();

    const handleActivity = () => {
      touchMichaelAiActivity();
    };
    window.addEventListener("pointerdown", handleActivity, true);
    window.addEventListener("keydown", handleActivity, true);

    const intervalId = window.setInterval(() => {
      if (isInteractionDisabled || isChatOpen) return;
      const snap = getMichaelAiState();
      if (snap.message !== null) return;
      const threshold = snap.quietMode ? QUIET_IDLE_PROMPT_MS : IDLE_PROMPT_MS;
      if (Date.now() - snap.lastActivityAt >= threshold) {
        triggerMichaelAiIdlePrompt();
      }
    }, 1000);

    return () => {
      window.removeEventListener("pointerdown", handleActivity, true);
      window.removeEventListener("keydown", handleActivity, true);
      window.clearInterval(intervalId);
    };
  }, [isVisible, isInteractionDisabled, isChatOpen]);

  const handleFaceClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isVisible || isInteractionDisabled) return;
    notifyMichaelAiChatOpened();
    onOpenChat();
  };

  const handleCloseBubble = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    dismissMichaelAiBubble(true);
  };

  const reactAnimClass = HIGH_ENERGY_EMOTIONS.has(emotion)
    ? "michaelai-react-shake"
    : message
    ? "michaelai-react-pop"
    : "";

  const bottomClass = isTempleMode ? "bottom-3" : "bottom-[88px]";
  const isEmojiOnly = Boolean(
    message && message.trim().length > 0 && EMOJI_ONLY_RE.test(message.trim())
  );

  return (
    <div
      data-michael-ai="true"
      className={`absolute ${bottomClass} right-8 z-[4500] flex flex-col items-end gap-1 pointer-events-none select-none transition-all duration-500 ease-out ${
        isVisible
          ? "opacity-100 translate-y-0 scale-100"
          : "opacity-0 translate-y-3 scale-95"
      }`}
    >
      {/* Pixelated speech bubble */}
      {isVisible && message && (
        <div
          key={messageId}
          role="status"
          aria-live="polite"
          data-no-pointer-cursor="true"
          style={{
            boxShadow:
              "0 -3px 0 0 #111, 0 3px 0 0 #111, -3px 0 0 0 #111, 3px 0 0 0 #111, 5px 5px 0 0 rgba(0,0,0,0.45)",
          }}
          className={`michaelai-bubble-in group relative mb-1.5 bg-[#fffef0] text-[#111111] pointer-events-auto ${
            isEmojiOnly
              ? "min-w-[68px] sm:min-w-[74px] mr-10 px-3.5 py-2 flex items-center justify-center"
              : "max-w-[230px] sm:max-w-[260px] mr-4 px-3 py-2 font-pixel text-[9px] sm:text-[10px] leading-[1.55] tracking-[0.02em]"
          }`}
        >
          {/* Hover-only close X button */}
          <button
            type="button"
            aria-label="Close MichaelAi message"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleCloseBubble}
            className="absolute -top-2.5 -left-2.5 w-5 h-5 flex items-center justify-center bg-[#ef4444] hover:bg-[#dc2626] text-white font-pixel text-[8px] leading-none border-2 border-[#111] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 cursor-pointer"
          >
            ×
          </button>

          <p
            className={
              isEmojiOnly
                ? "font-sans text-[30px] sm:text-[36px] leading-none text-center"
                : "break-words"
            }
          >
            {message}
          </p>

          {/* Pixelated stepped speech tail pointing down-right to Michael's face */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-[9px] w-[10px] h-[9px] bg-[#fffef0] ${
              isEmojiOnly ? "left-1/2 -translate-x-1/2" : "right-15"
            }`}
            style={{
              boxShadow: "-3px 0 0 0 #111, 3px 0 0 0 #111, 0 3px 0 0 #111",
            }}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-[15px] w-[6px] h-[6px] bg-[#fffef0] ${
              isEmojiOnly ? "left-[calc(50%+4px)] -translate-x-1/2" : "right-14"
            }`}
            style={{
              boxShadow: "-3px 0 0 0 #111, 3px 0 0 0 #111, 0 3px 0 0 #111",
            }}
          />
        </div>
      )}

      {/* MichaelAi face + emotion debug text beneath */}
      <div className="flex flex-col items-center">
        <div className="michaelai-idle-float">
          <button
            type="button"
            aria-label="Chat with MichaelAi"
            disabled={!isVisible || isInteractionDisabled}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleFaceClick}
            className={`relative block bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 ${
              isVisible && !isInteractionDisabled
                ? "pointer-events-auto cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95"
                : "pointer-events-none"
            }`}
          >
            <img
              key={`${messageId}-${emotion}`}
              src={faceSrc}
              alt="MichaelAi"
              draggable={false}
              className={`h-16 sm:h-[76px] w-auto object-contain select-none pointer-events-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)] ${reactAnimClass}`}
            />
          </button>
        </div>

        {/* Debug text showing active emotion until final face sprites are added */}
        <span
          data-michael-ai-emotion={emotion}
          className="mt-0.5 px-1.5 py-[1px] bg-black/75 border border-white/40 font-mono text-[9px] font-bold leading-tight text-yellow-200 tracking-wide whitespace-nowrap"
        >
          [{emotion}]
        </span>
      </div>
    </div>
  );
}
