"use client";

import { useEffect, useMemo, useState } from "react";

export interface CutoutSplice {
  topStartRatio: number;
  topEndRatio: number;
  bottomStartRatio: number;
  bottomEndRatio: number;
}

export interface CutoutOptions {
  mode?: "border" | "all-white";
  maxDim?: number;
  splice?: CutoutSplice;
}

const cutoutCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string>>();

function makeCacheKey(src: string, options?: CutoutOptions): string {
  const mode = options?.mode ?? "border";
  const maxDim = options?.maxDim ?? 900;
  const s = options?.splice
    ? `${options.splice.topStartRatio}-${options.splice.topEndRatio}-${options.splice.bottomStartRatio}-${options.splice.bottomEndRatio}`
    : "nosplice";
  return `${src}|${mode}|${maxDim}|${s}`;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function isExteriorWhite(r: number, g: number, b: number): boolean {
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  return r >= 228 && g >= 228 && b >= 228 && max - min <= 26;
}

function isInteriorPureWhite(r: number, g: number, b: number): boolean {
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  return r >= 242 && g >= 242 && b >= 242 && max - min <= 14;
}

export function getCutoutUrl(
  src: string,
  options?: CutoutOptions
): Promise<string> {
  const key = makeCacheKey(src, options);
  const cached = cutoutCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightCache.get(key);
  if (pending) return pending;

  const mode = options?.mode ?? "border";
  const maxDim = options?.maxDim ?? 900;
  const splice = options?.splice;

  const task = (async () => {
    const img = await loadHtmlImage(src);
    const natW = img.naturalWidth || 1;
    const natH = img.naturalHeight || 1;

    const topStartY = splice ? Math.round(natH * splice.topStartRatio) : 0;
    const topEndY = splice ? Math.round(natH * splice.topEndRatio) : natH;
    const topH = Math.max(1, topEndY - topStartY);

    const botStartY = splice ? Math.round(natH * splice.bottomStartRatio) : 0;
    const botEndY = splice ? Math.round(natH * splice.bottomEndRatio) : 0;
    const botH = splice ? Math.max(1, botEndY - botStartY) : 0;

    const srcOutW = natW;
    const srcOutH = topH + botH;
    const scale = Math.min(1, maxDim / Math.max(srcOutW, srcOutH));
    const w = Math.max(1, Math.round(srcOutW * scale));
    const h = Math.max(1, Math.round(srcOutH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return src;

    if (splice) {
      const dstTopH = Math.round(topH * scale);
      const dstBotH = h - dstTopH;
      ctx.drawImage(img, 0, topStartY, natW, topH, 0, 0, w, dstTopH);
      ctx.drawImage(img, 0, botStartY, natW, botH, 0, dstTopH, w, dstBotH);
    } else {
      ctx.drawImage(img, 0, 0, w, h);
    }

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const total = w * h;
    const cleared = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (idx: number) => {
      if (cleared[idx]) return;
      const p = idx * 4;
      if (data[p + 3] === 0 || isExteriorWhite(data[p], data[p + 1], data[p + 2])) {
        cleared[idx] = 1;
        queue[tail++] = idx;
      }
    };

    // Seed BFS from all four image borders
    for (let x = 0; x < w; x++) {
      tryEnqueue(x);
      tryEnqueue((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      tryEnqueue(y * w);
      tryEnqueue(y * w + (w - 1));
    }

    // 4-connected BFS exterior studio-white flood-fill
    while (head < tail) {
      const idx = queue[head++];
      const p = idx * 4;
      data[p + 3] = 0;

      const x = idx % w;
      if (x > 0) tryEnqueue(idx - 1);
      if (x < w - 1) tryEnqueue(idx + 1);
      if (idx >= w) tryEnqueue(idx - w);
      if (idx + w < total) tryEnqueue(idx + w);
    }

    // Optional interior pure-white gap removal (mesh bins, fan grills, tangled cables)
    if (mode === "all-white") {
      for (let i = 0; i < total; i++) {
        if (cleared[i]) continue;
        const p = i * 4;
        if (isInteriorPureWhite(data[p], data[p + 1], data[p + 2])) {
          cleared[i] = 1;
          data[p + 3] = 0;
        }
      }
    }

    // Soft 1px edge feathering where opaque pixels border cleared pixels
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (cleared[idx]) continue;
        const touchesBg =
          cleared[idx - 1] ||
          cleared[idx + 1] ||
          cleared[idx - w] ||
          cleared[idx + w];
        if (!touchesBg) continue;
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const max = r > g ? (r > b ? r : b) : g > b ? g : b;
        const min = r < g ? (r < b ? r : b) : g < b ? g : b;
        if (min >= 185 && max - min <= 34) {
          const lum = (r + g + b) / 3;
          const fade = Math.max(0, Math.min(1, (242 - lum) / 57));
          data[p + 3] = Math.round(data[p + 3] * fade);
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!blob) return src;

    const url = URL.createObjectURL(blob);
    cutoutCache.set(key, url);
    return url;
  })();

  inFlightCache.set(key, task);
  void task.finally(() => {
    inFlightCache.delete(key);
  });

  return task;
}

export function useCutoutSrc(
  src: string | null,
  options?: CutoutOptions
): string | null {
  const mode = options?.mode ?? "border";
  const maxDim = options?.maxDim ?? 900;
  const spliceTopStart = options?.splice?.topStartRatio;
  const spliceTopEnd = options?.splice?.topEndRatio;
  const spliceBotStart = options?.splice?.bottomStartRatio;
  const spliceBotEnd = options?.splice?.bottomEndRatio;

  const memoOptions = useMemo<CutoutOptions>(() => {
    const opts: CutoutOptions = { mode, maxDim };
    if (
      spliceTopStart !== undefined &&
      spliceTopEnd !== undefined &&
      spliceBotStart !== undefined &&
      spliceBotEnd !== undefined
    ) {
      opts.splice = {
        topStartRatio: spliceTopStart,
        topEndRatio: spliceTopEnd,
        bottomStartRatio: spliceBotStart,
        bottomEndRatio: spliceBotEnd,
      };
    }
    return opts;
  }, [mode, maxDim, spliceTopStart, spliceTopEnd, spliceBotStart, spliceBotEnd]);

  const cacheKey = src ? makeCacheKey(src, memoOptions) : null;
  const [resolved, setResolved] = useState<{ key: string; url: string } | null>(
    null
  );

  useEffect(() => {
    if (!src || !cacheKey) return;
    if (cutoutCache.has(cacheKey)) return;

    let cancelled = false;
    void getCutoutUrl(src, memoOptions)
      .then((url) => {
        if (!cancelled) {
          setResolved({ key: cacheKey, url });
        }
      })
      .catch(() => {
        // Leave null on error
      });

    return () => {
      cancelled = true;
    };
  }, [src, cacheKey, memoOptions]);

  if (!src || !cacheKey) return null;
  const cached = cutoutCache.get(cacheKey);
  if (cached) return cached;
  if (resolved && resolved.key === cacheKey) return resolved.url;
  return null;
}

const PRELOAD_ITEMS: readonly { src: string; options: CutoutOptions }[] = [
  {
    src: "/media/desk/Stage%201/stage1desklamp.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2desklamp.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1leftspeaker.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2leftspeaker.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1rightspeaker.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2rightspeaker.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1fan.jpeg",
    options: {
      mode: "all-white",
      splice: {
        topStartRatio: 0.128,
        topEndRatio: 0.558,
        bottomStartRatio: 0.872,
        bottomEndRatio: 0.972,
      },
    },
  },
  {
    src: "/media/desk/Stage%202/stage2fan.jpeg",
    options: { mode: "all-white" },
  },
  {
    src: "/media/desk/Stage%201/stage1keyboard.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2keyboard.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1mouse.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2mouse.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1whiteboard.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2whiteboard.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1dimensionpc.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2dimensionpc.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1messycables.jpeg",
    options: { mode: "all-white" },
  },
  {
    src: "/media/desk/Stage%202/stage2messycables.jpeg",
    options: { mode: "all-white" },
  },
  {
    src: "/media/desk/Stage%201/stage1guitar.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%202/stage2guitar.jpeg",
    options: { mode: "border" },
  },
  {
    src: "/media/desk/Stage%201/stage1garbagecan.jpeg",
    options: { mode: "all-white" },
  },
  {
    src: "/media/desk/Stage%202/stage2garbagecan.jpeg",
    options: { mode: "all-white" },
  },
];

let didPreloadCutouts = false;

export function preloadDeskCutouts(): void {
  if (typeof window === "undefined" || didPreloadCutouts) return;
  didPreloadCutouts = true;

  for (const item of PRELOAD_ITEMS) {
    void getCutoutUrl(item.src, item.options).catch(() => {});
  }
}
