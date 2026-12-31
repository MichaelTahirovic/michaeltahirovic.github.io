"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { ReviewItem } from "@/app/api/reviews/route";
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
const OWN_REVIEW_STORAGE_KEY = "mtos_my_review_v1";

interface StoredReviewAuth {
  id: string;
  editToken: string;
}

function readStoredReviewAuth(): StoredReviewAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(OWN_REVIEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReviewAuth> | null;
    if (
      parsed &&
      typeof parsed.id === "string" &&
      parsed.id.length > 0 &&
      typeof parsed.editToken === "string" &&
      parsed.editToken.length > 0
    ) {
      return { id: parsed.id, editToken: parsed.editToken };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredReviewAuth(auth: StoredReviewAuth): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OWN_REVIEW_STORAGE_KEY, JSON.stringify(auth));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearStoredReviewAuth(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(OWN_REVIEW_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function buildReviewAuthHeaders(): Record<string, string> {
  const auth = readStoredReviewAuth();
  if (!auth) return {};
  return { "x-review-auth": `${auth.id}:${auth.editToken}` };
}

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

async function fetchReviewsFromApi(): Promise<{
  reviews: ReviewItem[];
  ownReviewId: string | null;
}> {
  const res = await fetch(apiUrl("/api/reviews"), {
    cache: "no-store",
    headers: buildReviewAuthHeaders(),
  });
  const data = (await res.json()) as {
    reviews?: ReviewItem[];
    ownReviewId?: string | null;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || "Unable to load reviews.");
  }

  const nextReviews = Array.isArray(data.reviews) ? data.reviews : [];
  const nextOwnId =
    typeof data.ownReviewId === "string" &&
    nextReviews.some((r) => r.id === data.ownReviewId)
      ? data.ownReviewId
      : null;

  // Clear stale localStorage credentials if that review no longer exists
  const storedAuth = readStoredReviewAuth();
  if (
    storedAuth &&
    !nextOwnId &&
    !nextReviews.some((r) => r.id === storedAuth.id)
  ) {
    clearStoredReviewAuth();
  }

  return { reviews: nextReviews, ownReviewId: nextOwnId };
}

export default function ReviewsPage({ isOpen }: { isOpen?: boolean }) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [ownReviewId, setOwnReviewId] = useState<string | null>(null);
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

  const ownReview = ownReviewId
    ? reviews.find((r) => r.id === ownReviewId) ?? null
    : null;
  const isEditingOwnReview = ownReview !== null;

  const loadReviews = useCallback(async (): Promise<{
    reviews: ReviewItem[];
    ownReviewId: string | null;
  } | null> => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await fetchReviewsFromApi();
      setReviews(result.reviews);
      setOwnReviewId(result.ownReviewId);
      return result;
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to load reviews.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchReviewsFromApi()
      .then((result) => {
        if (cancelled) return;
        setReviews(result.reviews);
        setOwnReviewId(result.ownReviewId);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Unable to load reviews.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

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

  const openEditForm = (review: ReviewItem) => {
    setName(review.name);
    setMessage(review.message);
    setRating(5);
    setHoverStar(null);
    setRigNotice(null);
    setAvatarDataUrl(review.avatarDataUrl);
    setPreviewColor(review.avatarColor);
    setFormError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setShowForm(true);
  };

  const handleToggleForm = () => {
    if (showForm) {
      setFormError(null);
      setShowForm(false);
      return;
    }
    if (ownReview) {
      openEditForm(ownReview);
    } else {
      resetForm();
      setShowForm(true);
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
      setFormError("Please write a short review before submitting.");
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      if (ownReview) {
        const storedAuth = readStoredReviewAuth();
        const res = await fetch(apiUrl("/api/reviews"), {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...buildReviewAuthHeaders(),
          },
          body: JSON.stringify({
            id: ownReview.id,
            editToken: storedAuth?.editToken,
            name: trimmedName,
            rating: 5,
            message: trimmedMessage,
            avatarDataUrl,
            avatarColor: previewColor,
          }),
        });
        const data = (await res.json()) as {
          review?: ReviewItem;
          ownReviewId?: string;
          error?: string;
        };
        if (res.status === 404) {
          clearStoredReviewAuth();
          await loadReviews();
          throw new Error(data.error || "Your review could not be found.");
        }
        if (!res.ok || !data.review) {
          throw new Error(data.error || "Could not update your review.");
        }

        const updated = data.review;
        setReviews((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setOwnReviewId(updated.id);
        setShowForm(false);
      } else {
        const res = await fetch(apiUrl("/api/reviews"), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...buildReviewAuthHeaders(),
          },
          body: JSON.stringify({
            name: trimmedName,
            rating: 5,
            message: trimmedMessage,
            avatarDataUrl,
            avatarColor: previewColor,
          }),
        });
        const data = (await res.json()) as {
          review?: ReviewItem;
          ownReviewId?: string;
          editToken?: string;
          error?: string;
        };

        if (res.status === 409) {
          const reloaded = await loadReviews();
          const existing =
            reloaded?.reviews.find((r) => r.id === reloaded.ownReviewId) ?? null;
          if (existing) {
            openEditForm(existing);
          }
          setFormError(
            data.error ||
              "You have already posted a review. You can edit your existing review instead."
          );
          return;
        }

        if (!res.ok || !data.review) {
          throw new Error(data.error || "Could not post review.");
        }

        if (typeof data.editToken === "string" && data.editToken.length > 0) {
          writeStoredReviewAuth({
            id: data.review.id,
            editToken: data.editToken,
          });
        }

        setReviews((prev) => [data.review!, ...prev]);
        setOwnReviewId(data.review.id);
        resetForm();
        setShowForm(false);
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : ownReview
            ? "Could not update your review."
            : "Could not post review."
      );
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
            onClick={handleToggleForm}
            className="cursor-pointer win98-bevel bg-[#fef3c7] hover:bg-white text-[#78350f] px-2.5 py-1 text-[11px] font-bold"
          >
            {showForm
              ? "← Back"
              : isEditingOwnReview
                ? "Edit Your Review"
                : "+ Add Review"}
          </button>
        </div>
      </div>

      {/* ================= ADD / EDIT REVIEW FORM ================= */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          onMouseDown={(e) => e.stopPropagation()}
          className="win98-bevel bg-[#f7f6f0] p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between border-b border-[#d4d0c8] pb-1">
            <span className="text-xs font-bold text-[#78350f]">
              {isEditingOwnReview ? "Edit Your Review" : "Write a Global Review"}
            </span>
            <span className="text-[10px] text-zinc-600">
              {isEditingOwnReview
                ? "You can edit your review anytime"
                : "Visible to all visitors • 1 review per visitor"}
            </span>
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
              {submitting
                ? isEditingOwnReview
                  ? "Saving..."
                  : "Posting..."
                : isEditingOwnReview
                  ? "Save Changes"
                  : "Post Review"}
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
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                }}
                className="cursor-pointer win98-bevel bg-[#0054e3] hover:bg-[#1967ee] text-white px-4 py-1.5 text-xs font-bold"
              >
                Add a Review
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {reviews.map((review) => {
                const isMine = ownReviewId !== null && review.id === ownReviewId;
                return (
                  <article
                    key={review.id}
                    className={`win98-bevel p-2.5 flex items-start gap-2.5 ${
                      isMine ? "bg-[#fffbeb]" : "bg-[#f7f6f0]"
                    }`}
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
                          {isMine && (
                            <span className="text-[10px] font-bold bg-[#fef3c7] text-[#78350f] border border-[#f59e0b] px-1.5 py-0 rounded-[2px] shrink-0">
                              Your Review
                            </span>
                          )}
                          <span
                            className="text-xs text-amber-500 tracking-wide shrink-0"
                            aria-label="5 out of 5 stars"
                          >
                            ★★★★★
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {review.createdAt && (
                            <span className="text-[10px] text-zinc-500">
                              {formatReviewDate(review.createdAt)}
                              {review.updatedAt ? " (edited)" : ""}
                            </span>
                          )}
                          {isMine && (
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={() => openEditForm(review)}
                              className="cursor-pointer win98-bevel bg-[#ece9d8] hover:bg-white px-2 py-0.5 text-[10px] font-bold text-[#78350f]"
                            >
                              Edit
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-zinc-800 leading-relaxed whitespace-pre-wrap break-words">
                        {review.message}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= CLASSIC XP STATUS BAR ================= */}
      <div className="win98-inset bg-[#ece9d8] px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-700">
        <span>
          {reviews.length === 0
            ? "0 global reviews • 1 review per visitor"
            : `${reviews.length} global ${reviews.length === 1 ? "review" : "reviews"}`}
        </span>
        <span>
          {isEditingOwnReview
            ? "Your review posted • 5.0 ★ Average"
            : "5.0 ★ Average"}
        </span>
      </div>
    </div>
  );
}
