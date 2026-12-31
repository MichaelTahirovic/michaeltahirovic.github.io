"use client";

import { useMemo, useState } from "react";
import {
  buildShareLink,
  formatShareEnvelopeMessage,
} from "@/app/_shareLink/shareLink";
import {
  IPOD_BTN,
  IPOD_BTN_DARK,
  IPOD_CARD,
  IPOD_SECTION_HEADER,
} from "./ipodUi";

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function IpodShareView() {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [customMessage, setCustomMessage] = useState("");
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string>("");
  const [errorText, setErrorText] = useState<string>("");

  const previewMessage = useMemo(
    () =>
      formatShareEnvelopeMessage({
        name,
        location,
        custom: useCustom ? customMessage : "",
      }),
    [name, location, useCustom, customMessage]
  );

  const handleSend = () => {
    setErrorText("");
    setStatusText("");

    const cleanName = name.trim();
    const cleanLocation = location.trim();
    const cleanCustom = useCustom ? customMessage.trim() : "";

    if (!cleanName) {
      setErrorText("Please enter a name.");
      return;
    }
    if (!useCustom && !cleanLocation) {
      setErrorText("Please enter a location.");
      return;
    }
    if (useCustom && !cleanCustom) {
      setErrorText("Please enter a custom message.");
      return;
    }

    const url = buildShareLink(window.location.origin, {
      name: cleanName,
      location: cleanLocation,
      custom: cleanCustom,
    });
    setGeneratedUrl(url);

    // Trigger native share sheet synchronously with URL-only payload so Apple AirDrop prioritizes opening the link
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      navigator
        .share({ url })
        .then(() => {
          setStatusText("Share sheet opened!");
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") {
            setStatusText("");
            return;
          }
          void copyTextToClipboard(url).then((copied) => {
            setStatusText(
              copied ? "Link copied to clipboard!" : "Link ready below."
            );
          });
        });
      return;
    }

    void copyTextToClipboard(url).then((copied) => {
      setStatusText(copied ? "Link copied to clipboard!" : "Link ready below.");
    });
  };

  const handleCopyLink = () => {
    if (!generatedUrl) return;
    void copyTextToClipboard(generatedUrl).then((copied) => {
      setStatusText(copied ? "Link copied to clipboard!" : "Copy failed.");
    });
  };

  return (
    <div className="bg-[#f4f4f5] text-[#18181b] min-h-full pb-4 select-text">
      <div className={IPOD_SECTION_HEADER}>Envelope Details</div>

      <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
        {/* Name */}
        <label className="flex flex-col gap-1 px-3 py-2.5">
          <span className="text-[10.5px] font-semibold text-[#52525b]">Name</span>
          <input
            type="text"
            aria-label="Name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errorText) setErrorText("");
            }}
            placeholder="Recipient's name"
            className="w-full rounded-[6px] border border-[#d4d4d8] bg-[#fafafa] px-2.5 py-1.5 text-[12px] text-[#18181b] placeholder:text-[#a1a1aa] focus:outline-none focus:border-[#52525b] focus:bg-white"
          />
        </label>

        {/* Location */}
        <label className="flex flex-col gap-1 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[10.5px] font-semibold ${
                useCustom ? "text-[#a1a1aa]" : "text-[#52525b]"
              }`}
            >
              Location
            </span>
            {useCustom && (
              <span className="text-[9.5px] text-[#a1a1aa]">Optional</span>
            )}
          </div>
          <input
            type="text"
            aria-label="Location"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              if (errorText) setErrorText("");
            }}
            placeholder="Where you met"
            className={`w-full rounded-[6px] border border-[#d4d4d8] px-2.5 py-1.5 text-[12px] placeholder:text-[#a1a1aa] focus:outline-none focus:border-[#52525b] focus:bg-white ${
              useCustom
                ? "bg-[#f4f4f5] text-[#71717a]"
                : "bg-[#fafafa] text-[#18181b]"
            }`}
          />
        </label>

        {/* Custom Checkbox (+ conditional textarea) */}
        <div className="px-3 py-2.5 space-y-2">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              aria-label="Custom"
              checked={useCustom}
              onChange={(e) => {
                setUseCustom(e.target.checked);
                if (errorText) setErrorText("");
              }}
              className="w-4 h-4 accent-[#27272a] rounded cursor-pointer"
            />
            <span className="text-[11.5px] font-semibold text-[#18181b]">
              Custom
            </span>
          </label>

          {useCustom && (
            <textarea
              rows={3}
              aria-label="Custom message"
              value={customMessage}
              onChange={(e) => {
                setCustomMessage(e.target.value);
                if (errorText) setErrorText("");
              }}
              placeholder="Replaces everything after 'Hey [name],'"
              className="w-full rounded-[6px] border border-[#d4d4d8] bg-[#fafafa] px-2.5 py-1.5 text-[11.5px] leading-snug text-[#18181b] placeholder:text-[#a1a1aa] focus:outline-none focus:border-[#52525b] focus:bg-white resize-y"
            />
          )}
        </div>
      </div>

      {/* Live Preview */}
      <div className={IPOD_SECTION_HEADER}>Preview</div>
      <div className="p-2.5">
        <div className={`${IPOD_CARD} p-3 space-y-1.5 bg-[#fcfcfa]`}>
          <p className="text-[12px] font-bold text-[#18181b]">
            {previewMessage.greeting}
          </p>
          <p className="text-[11px] leading-relaxed whitespace-pre-wrap break-words text-[#3f3f46]">
            {previewMessage.body}
          </p>
          {previewMessage.signoff && (
            <p className="text-[11px] font-semibold text-[#18181b] pt-0.5">
              {previewMessage.signoff}
            </p>
          )}
          {previewMessage.ps && (
            <p className="text-[10px] text-[#71717a]">{previewMessage.ps}</p>
          )}
        </div>
      </div>

      {/* Send Button & Status */}
      <div className="px-2.5 space-y-2">
        {errorText && (
          <p
            role="alert"
            className="text-[10.5px] font-medium text-[#b91c1c] bg-white border border-[#fecaca] rounded-[6px] px-2.5 py-1.5"
          >
            {errorText}
          </p>
        )}

        <button
          type="button"
          onClick={handleSend}
          className={`${IPOD_BTN_DARK} w-full py-2 text-[12px] font-semibold`}
        >
          Send
        </button>

        {statusText && (
          <p
            role="status"
            className="text-[10.5px] font-medium text-[#3f3f46] text-center"
          >
            {statusText}
          </p>
        )}

        {generatedUrl && (
          <div className={`${IPOD_CARD} p-2.5 space-y-1.5`}>
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#71717a]">
              Generated Link
            </div>
            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#f4f4f5] px-2 py-1.5 text-[10px] font-mono text-[#27272a] break-all">
              {generatedUrl}
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className={`${IPOD_BTN} w-full py-1.5 text-[11px] font-semibold`}
            >
              Copy Link
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
