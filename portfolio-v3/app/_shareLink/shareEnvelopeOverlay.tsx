"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  formatShareEnvelopeMessage,
  type ShareEnvelopePayload,
} from "./shareLink";

type EnvelopePhase = "closed" | "opening" | "open" | "closing";

const CLOSED_ENVELOPE_SRC = "/media/sharingAssets/closedEnvelope.png";
const OPEN_ENVELOPE_SRC = "/media/sharingAssets/openEnvelope.png";
const AUTO_OPEN_DELAY_MS = 1350;
const OPENING_TRANSITION_MS = 420;
const CLOSING_TRANSITION_MS = 360;
const PRELOAD_SAFETY_MS = 2200;

export default function ShareEnvelopeOverlay({
  payload,
  onClose,
}: {
  payload: ShareEnvelopePayload;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<EnvelopePhase>("closed");
  const openImageReadyRef = useRef(false);
  const wantOpenRef = useRef(false);
  const startedOpeningRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const message = useMemo(() => formatShareEnvelopeMessage(payload), [payload]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const beginOpening = useCallback(() => {
    if (startedOpeningRef.current) return;
    startedOpeningRef.current = true;
    setPhase("opening");
    scheduleTimer(() => {
      setPhase("open");
    }, OPENING_TRANSITION_MS);
  }, [scheduleTimer]);

  useEffect(() => {
    const img = new window.Image();
    img.src = OPEN_ENVELOPE_SRC;

    const markReady = () => {
      if (openImageReadyRef.current) return;
      openImageReadyRef.current = true;
      if (wantOpenRef.current) {
        beginOpening();
      }
    };

    if (img.complete) {
      openImageReadyRef.current = true;
    } else {
      img.onload = markReady;
      img.onerror = markReady;
    }

    // Safety fallback so slow connections never stall on the closed envelope
    scheduleTimer(markReady, PRELOAD_SAFETY_MS);

    // Automatically open the envelope after the entrance animation
    scheduleTimer(() => {
      wantOpenRef.current = true;
      if (openImageReadyRef.current) {
        beginOpening();
      }
    }, AUTO_OPEN_DELAY_MS);

    const activeTimers = timersRef.current;
    return () => {
      img.onload = null;
      img.onerror = null;
      activeTimers.forEach((id) => window.clearTimeout(id));
      activeTimers.length = 0;
    };
  }, [beginOpening, scheduleTimer]);

  const handleTapClosedEnvelope = () => {
    if (phase !== "closed") return;
    wantOpenRef.current = true;
    beginOpening();
  };

  const handleClose = () => {
    if (phase === "closing") return;
    setPhase("closing");
    scheduleTimer(() => {
      onClose();
    }, CLOSING_TRANSITION_MS);
  };

  const isClosing = phase === "closing";
  const showClosed = phase === "closed" || phase === "opening";
  const showOpen = phase === "opening" || phase === "open" || phase === "closing";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personal envelope message"
      className={`fixed inset-0 z-[20000] overflow-hidden flex items-center justify-center bg-zinc-950/65 backdrop-blur-[3px] backdrop-grayscale-[80%] transition-opacity duration-[360ms] ease-in-out ${
        isClosing ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Closed Envelope Stage */}
      {showClosed && (
        <button
          type="button"
          onClick={handleTapClosedEnvelope}
          aria-label="Open envelope"
          className={`absolute flex items-center justify-center bg-transparent border-0 p-0 focus:outline-none cursor-pointer transition-all duration-[420ms] ease-out ${
            phase === "opening"
              ? "opacity-0 scale-105 -translate-y-4 pointer-events-none"
              : "opacity-100 share-envelope-enter"
          }`}
        >
          <img
            src={CLOSED_ENVELOPE_SRC}
            alt="Closed envelope with wax seal"
            draggable={false}
            className="w-[min(88vw,520px)] aspect-[3072/2048] object-contain select-none pointer-events-none drop-shadow-[0_24px_44px_rgba(0,0,0,0.6)]"
          />
        </button>
      )}

      {/* Open Envelope Stage (geometry locked to 5673x5472 openEnvelope.png paper card) */}
      {showOpen && (
        <div
          className={`relative w-[min(130vw,104dvh,780px)] aspect-[5673/5472] shrink-0 transition-all duration-[420ms] ease-out ${
            phase === "closing"
              ? "opacity-0 scale-95 translate-y-3"
              : "share-envelope-open-in"
          }`}
        >
          <img
            src={OPEN_ENVELOPE_SRC}
            alt="Opened letter envelope"
            draggable={false}
            className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_24px_48px_rgba(0,0,0,0.55)]"
          />

          {/* Letter text locked to the exact tilted white card inside openEnvelope.png */}
          <div
            style={{
              left: "52.4%",
              top: "50.36%",
              width: "57.5%",
              height: "41.5%",
              transform: "translate(-50%, -50%) rotate(13.3deg)",
              containerType: "inline-size",
            }}
            className="share-envelope-letter-in absolute flex flex-col justify-between p-[2cqw] text-[#1f2937]"
          >
            <div className="flex-1 min-h-0 overflow-y-auto space-y-[1.4cqw] font-handwriting [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <p className="text-[6cqw] font-bold leading-[1.1] text-[#111827]">
                {message.greeting}
              </p>
              <p className="text-[5.2cqw] font-medium leading-[1.16] whitespace-pre-wrap break-words text-[#1f2937]">
                {message.body}
              </p>
              {message.signoff && (
                <p className="text-[5.3cqw] font-bold leading-[1.12] text-[#111827] pt-[0.5cqw]">
                  {message.signoff}
                </p>
              )}
              {message.ps && (
                <p className="text-[4.3cqw] font-medium leading-[1.12] text-[#4b5563]">
                  {message.ps}
                </p>
              )}
            </div>

            <div className="shrink-0 pt-[1.5cqw] flex justify-center">
              <button
                type="button"
                aria-label="Close envelope"
                onClick={handleClose}
                className="px-[6cqw] py-[1.5cqw] rounded-full border border-[#374151] bg-[#1f2937] hover:bg-[#111827] text-[#fafaf9] font-sans text-[3.7cqw] font-semibold tracking-wide shadow-sm cursor-pointer active:scale-95 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
