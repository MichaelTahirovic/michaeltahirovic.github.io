"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { ReviewItem } from "@/app/_computerScreen/types/reviews";
import { apiUrl } from "@/app/_computerScreen/utils/apiBase";

const AVATAR_COLORS = [
  "#0054e3",
  "#dc2626",
  "#059669",
  "#7c3aed",
  "#d97706",
  "#db2777",
  "#0891b2",
  "#4f46e5",
  "#ea580c",
  "#0d9488",
] as const;

const MAX_NAME_LEN = 60;
const MAX_MESSAGE_LEN = 600;

function pickRandomAvatarColor(): string {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

function formatReviewDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image."));
      el.src = objectUrl;
    });

    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function readJsonSafely<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default function ReviewsPage({ isOpen }: { isOpen?: boolean }) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const [starBounceKey, setStarBounceKey] = useState(0);
  const [rigNotice, setRigNotice] = useState<string | null>(null);

  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [previewColor, setPreviewColor] = useState<string>(() => pickRandomAvatarColor());
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const rigNoticeTimerRef = useRef<number | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(apiUrl("/api/reviews"), { cache: "no-store" });
      const data = await readJsonSafely<{ reviews?: ReviewItem[]; error?: string }>(res);
      if (!data) {
        setReviews([]);
        throw new Error("Reviews backend is not connected yet.");
      }
      if (!res.ok) {
        throw new Error(data.error || "Unable to load reviews.");
      }
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to load reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    if (isOpen) {
      void loadReviews();
    }
  }, [isOpen, loadReviews]);

  useEffect(() => {
    return () => {
      if (rigNoticeTimerRef.current !== null) {
        window.clearTimeout(rigNoticeTimerRef.current);
      }
    };
  }, []);

  const handleStarClick = (clickedStar: number) => {
    // Always locks rating to 5 regardless of which star the visitor clicks
    setRating(5);
    setHoverStar(null);
    setStarBounceKey((k) => k + 1);

    if (clickedStar < 5) {
      setRigNotice("Looks like you misclicked! Set back to 5 stars :)");
      if (rigNoticeTimerRef.current !== null) {
        window.clearTimeout(rigNoticeTimerRef.current);
      }
      rigNoticeTimerRef.current = window.setTimeout(() => {
        setRigNotice(null);
        rigNoticeTimerRef.current = null;
      }, 2400);
    } else {
      setRigNotice(null);
    }
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Please choose an image file for your avatar.");
      return;
    }

    try {
      setFormError(null);
      const dataUrl = await resizeAvatarToDataUrl(file);
      setAvatarDataUrl(dataUrl);
    } catch {
      setFormError("Could not process that image. Please try another photo.");
    }
  };

  const resetForm = () => {
    setName("");
    setMessage("");
    setRating(5);
    setHoverStar(null);
    setRigNotice(null);
    setAvatarDataUrl(null);
    setPreviewColor(pickRandomAvatarColor());
    setFormError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setFormError("Please enter your name.");
      return;
    }
    if (!trimmedMessage) {
      setFormError("Please write a short review before posting.");
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch(apiUrl("/api/reviews"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          rating: 5,
          message: trimmedMessage,
          avatarDataUrl,
          avatarColor: previewColor,
        }),
      });
      const data = await readJsonSafely<{ review?: ReviewItem; error?: string }>(res);
      if (!data) {
        throw new Error("Reviews backend is not connected yet.");
      }
      if (!res.ok || !data.review) {
        throw new Error(data.error || "Could not post review.");
      }

      setReviews((prev) => [data.review!, ...prev]);
      resetForm();
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not post review.");
    } finally {
      setSubmitting(false);
    }
  };

  const displayedStars = hoverStar ?? rating;

  return (
    <div className="@container w-full bg-[#ece9d8] text-black win98-bevel p-2 space-y-2.5">
      {/* ================= XP REVIEWS HEADER ================= */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[3px] text-white border border-[#78350f]"
        style={{ backgroundColor: "#b45309" }}
      >
        <div className="min-w-0">
          <h1 className="text-sm @sm:text-base font-bold tracking-tight [text-shadow:1px_1px_1px_rgba(0,0,0,0.5)]">
            Visitor Reviews
          </h1>
          <p className="text-[11px] text-amber-100">Global 5.0 ★ Guestbook</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {reviews.length > 0 && (
            <span className="text-[11px] font-bold bg-black/30 border border-white/35 px-2 py-0.5 rounded-[2px] text-amber-200">
              5.0 ★ • {reviews.length} {reviews.length === 1 ? "Review" : "Reviews"}
            </span>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => void loadReviews()}
            disabled={loading}
            className="cursor-pointer win98-bevel bg-[#ece9d8] hover:bg-white text-black px-2 py-1 text-[11px] font-semibold disabled:opacity-60"
          >
            Refresh
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => {
              setFormError(null);
              setShowForm((prev) => !prev);
            }}
            className="cursor-pointer win98-bevel bg-[#fef3c7] hover:bg-white text-[#78350f] px-2.5 py-1 text-[11px] font-bold"
          >
            {showForm ? "← Back" : "+ Add Review"}
          </button>
        </div>
      </div>

      {/* ================= ADD REVIEW FORM ================= */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          onMouseDown={(e) => e.stopPropagation()}
          className="win98-bevel bg-[#f7f6f0] p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between border-b border-[#d4d0c8] pb-1">
            <span className="text-xs font-bold text-[#78350f]">Write a Global Review</span>
            <span className="text-[10px] text-zinc-600">Visible to all visitors</span>
          </div>

          {/* Avatar Preview & Optional Photo Upload */}
          <div className="flex flex-wrap items-center gap-2.5 win98-inset bg-white p-1.5">
            <div
              className="w-10 h-10 shrink-0 win98-inset overflow-hidden flex items-center justify-center font-bold text-base text-white select-none"
              style={{ backgroundColor: avatarDataUrl ? "#111827" : previewColor }}
            >
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt="Avatar preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitial(name)
              )}
            </div>

            <div className="flex-1 min-w-[160px] space-y-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-zinc-800">
                  Profile Photo (optional)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleAvatarChange(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer win98-bevel bg-[#ece9d8] hover:bg-white px-2.5 py-0.5 text-[11px] font-semibold"
                  >
                    {avatarDataUrl ? "Change Photo" : "Upload Photo"}
                  </button>
                  {avatarDataUrl && (
                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        setAvatarDataUrl(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="cursor-pointer win98-bevel bg-[#ece9d8] hover:bg-white px-2 py-0.5 text-[11px] text-zinc-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              {!avatarDataUrl && (
                <p className="text-[10px] text-zinc-500">
                  No photo? Uses your initial on a random color.
                </p>
              )}
            </div>
          </div>

          {/* Name Input + Rigged 5-Star Selector */}
          <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2.5 items-start">
            <div className="space-y-1">
              <label htmlFor="review-name" className="block text-[11px] font-bold text-zinc-800">
                Your Name
              </label>
              <input
                id="review-name"
                type="text"
                maxLength={MAX_NAME_LEN}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                placeholder="Enter your name..."
                className="w-full win98-inset bg-white px-2 py-1 text-xs text-black outline-none"
              />
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-zinc-800">
                Rating (out of 5 stars)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  key={starBounceKey}
                  onMouseLeave={() => setHoverStar(null)}
                  className="inline-flex items-center gap-0.5 win98-inset bg-white px-2 py-0.5"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = star <= displayedStars;
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverStar(star)}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => handleStarClick(star)}
                        aria-label={`Select ${star} out of 5 stars`}
                        className={`cursor-pointer text-base leading-none px-0.5 transition-transform hover:scale-110 active:scale-95 ${
                          isFilled ? "text-amber-500" : "text-zinc-300"
                        }`}
                      >
                        ★
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] font-bold text-[#78350f]">5 / 5 ★</span>
              </div>
              {rigNotice && (
                <p className="text-[10px] font-semibold text-[#b45309] bg-[#fef3c7] border border-[#fcd34d] px-1.5 py-0.5 inline-block">
                  {rigNotice}
                </p>
              )}
            </div>
          </div>

          {/* Message Input */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="review-message" className="font-bold text-zinc-800">
                Your Review
              </label>
              <span className="text-[10px] text-zinc-500">
                {message.length} / {MAX_MESSAGE_LEN}
              </span>
            </div>
            <textarea
              id="review-message"
              rows={2}
              maxLength={MAX_MESSAGE_LEN}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
              placeholder="Write whatever you'd like about Michael..."
              className="w-full win98-inset bg-white px-2 py-1 text-xs text-black outline-none resize-y"
            />
          </div>

          {formError && (
            <div className="bg-red-100 border border-red-400 text-red-800 px-2 py-1 text-[11px] font-semibold">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-0.5">
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => {
                setFormError(null);
                setShowForm(false);
              }}
              className="cursor-pointer win98-bevel bg-[#ece9d8] hover:bg-white px-3 py-1 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              onMouseDown={(e) => e.stopPropagation()}
              className="cursor-pointer win98-bevel bg-[#0054e3] hover:bg-[#1967ee] text-white px-4 py-1 text-xs font-bold disabled:opacity-60"
            >
              {submitting ? "Posting..." : "Post Review"}
            </button>
          </div>
        </form>
      )}

      {/* ================= REVIEWS LIST / EMPTY STATE ================= */}
      {(reviews.length > 0 || !showForm || loading || Boolean(loadError)) && (
        <div className="win98-inset bg-white p-2.5 space-y-2">
          {loadError && (
            <div className="bg-red-100 border border-red-400 text-red-800 px-2.5 py-1.5 text-xs font-semibold flex items-center justify-between gap-2">
              <span>{loadError}</span>
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => void loadReviews()}
                className="cursor-pointer underline font-bold"
              >
                Retry
              </button>
            </div>
          )}

          {loading && reviews.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-600 font-medium">
              Loading global reviews...
            </div>
          ) : reviews.length === 0 && !showForm ? (
            <div className="py-10 px-4 text-center space-y-3 bg-[#f9f8f4] win98-inset">
              <div className="text-2xl tracking-widest text-amber-500 select-none" aria-hidden="true">
                ★★★★★
              </div>
              <p className="text-sm @sm:text-base font-bold text-zinc-900">
                No reviews yet! Add one now!
              </p>
              <p className="text-xs text-zinc-600 max-w-sm mx-auto">
                Be the first visitor to leave a global 5-star review on MTOS.
              </p>
              <button
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setShowForm(true)}
                className="cursor-pointer win98-bevel bg-[#0054e3] hover:bg-[#1967ee] text-white px-4 py-1.5 text-xs font-bold"
              >
                Add a Review
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="win98-bevel bg-[#f7f6f0] p-2.5 flex items-start gap-2.5"
                >
                  <div
                    className="w-11 h-11 shrink-0 win98-inset overflow-hidden flex items-center justify-center font-bold text-lg text-white select-none"
                    style={{
                      backgroundColor: review.avatarDataUrl ? "#111827" : review.avatarColor,
                    }}
                  >
                    {review.avatarDataUrl ? (
                      <img
                        src={review.avatarDataUrl}
                        alt={`${review.name}'s avatar`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getInitial(review.name)
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-xs font-bold text-zinc-900 truncate">
                          {review.name}
                        </span>
                        <span
                          className="text-xs text-amber-500 tracking-wide shrink-0"
                          aria-label="5 out of 5 stars"
                        >
                          ★★★★★
                        </span>
                      </div>
                      {review.createdAt && (
                        <span className="text-[10px] text-zinc-500 shrink-0">
                          {formatReviewDate(review.createdAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-800 leading-relaxed whitespace-pre-wrap break-words">
                      {review.message}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= CLASSIC XP STATUS BAR ================= */}
      <div className="win98-inset bg-[#ece9d8] px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-700">
        <span>
          {reviews.length === 0
            ? "0 global reviews"
            : `${reviews.length} global ${reviews.length === 1 ? "review" : "reviews"}`}
        </span>
        <span>5.0 ★ Average • Ready</span>
      </div>
    </div>
  );
}
