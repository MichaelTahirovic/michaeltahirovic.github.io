"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { IpodGameAction, IpodGameHandle } from "./ipodGamesTypes";

interface CatRunnerWindow extends Window {
  __mtosIpodAction?: (action: IpodGameAction) => void;
  __mtosApplyMute?: (muted: boolean) => void;
  soundManager?: { stopMusic?: () => void };
}

const IpodCatRunner = forwardRef<IpodGameHandle>(function IpodCatRunner(_, ref) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      sendInput: (action: IpodGameAction) => {
        const win = iframeRef.current?.contentWindow as CatRunnerWindow | null;
        if (!win) return;
        try {
          if (typeof win.__mtosIpodAction === "function") {
            win.__mtosIpodAction(action);
            return;
          }
        } catch {
          // Cross-origin fallback
        }
        try {
          win.postMessage({ event: "ipod.action", action }, "*");
        } catch {
          // Ignore detached iframe
        }
      },
    }),
    []
  );

  // Stop music & mute on unmount so audio never leaks after exiting to the iPod menu
  useEffect(() => {
    const iframe = iframeRef.current;
    return () => {
      try {
        const win = iframe?.contentWindow as CatRunnerWindow | null;
        win?.soundManager?.stopMusic?.();
        win?.__mtosApplyMute?.(true);
      } catch {
        // Ignore detached iframe cleanup errors
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-[#1a1524] overflow-hidden">
      {!loaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#f4f4f5] text-[#3f3f46] text-[11px] font-medium">
          <div className="w-5 h-5 border-2 border-[#27272a] border-t-transparent rounded-full animate-spin" />
          <span>Loading CatRunner…</span>
        </div>
      )}
      <iframe
        ref={iframeRef}
        src="/games/cat-runner/index.html?ipod=1"
        title="CatRunner — Whiskers Rush"
        allow="autoplay *"
        onLoad={() => setLoaded(true)}
        className="block w-full h-full border-0 bg-[#1a1524]"
      />
    </div>
  );
});

export default IpodCatRunner;
