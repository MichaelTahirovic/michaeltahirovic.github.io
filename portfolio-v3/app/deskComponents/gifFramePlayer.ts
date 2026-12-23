export interface SplicedGifSlices {
  width: number;
  topStartY: number;
  topHeight: number;
  bottomStartY: number;
  bottomHeight: number;
}

export interface GifFramePlayer {
  frameCount: number;
  frameDelayMs: number;
  renderFrame: (
    frameIndex: number,
    ctx: CanvasRenderingContext2D
  ) => Promise<void> | void;
  dispose: () => void;
}

interface NativeImageDecodeResult {
  image: CanvasImageSource & {
    duration?: number | null;
    close?: () => void;
  };
}

interface NativeImageDecoder {
  completed: Promise<void>;
  tracks: {
    selectedTrack: {
      frameCount: number;
    } | null;
  };
  decode: (options: { frameIndex: number }) => Promise<NativeImageDecodeResult>;
  close: () => void;
}

interface NativeImageDecoderCtor {
  new (init: { data: BufferSource; type: string }): NativeImageDecoder;
}

interface ParsedGifFrame {
  left: number;
  top: number;
  width: number;
  height: number;
  interlaced: boolean;
  delayMs: number;
  transparentIndex: number;
  colorTable: Uint8Array;
  lzwMinCodeSize: number;
  dataOffset: number;
}

const INTERLACE_OFFSETS = [0, 4, 2, 1];
const INTERLACE_STEPS = [8, 8, 4, 2];

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function skipSubBlocks(bytes: Uint8Array, offset: number): number {
  let pos = offset;
  while (pos < bytes.length) {
    const size = bytes[pos++];
    if (size === 0) break;
    pos += size;
  }
  return pos;
}

function decodeLzw(
  bytes: Uint8Array,
  dataOffset: number,
  minCodeSize: number,
  pixelCount: number,
  output: Uint8Array
): void {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let codeMask = (1 << codeSize) - 1;
  let nextCode = endCode + 1;

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);

  let pos = dataOffset;
  let blockRemaining = 0;
  let bitBuffer = 0;
  let bitCount = 0;

  let prevCode = -1;
  let firstChar = 0;
  let outIdx = 0;

  while (outIdx < pixelCount) {
    while (bitCount < codeSize) {
      if (blockRemaining === 0) {
        if (pos >= bytes.length) return;
        blockRemaining = bytes[pos++];
        if (blockRemaining === 0) return;
      }
      bitBuffer |= bytes[pos++] << bitCount;
      bitCount += 8;
      blockRemaining--;
    }

    const code = bitBuffer & codeMask;
    bitBuffer >>>= codeSize;
    bitCount -= codeSize;

    if (code === clearCode) {
      codeSize = minCodeSize + 1;
      codeMask = (1 << codeSize) - 1;
      nextCode = endCode + 1;
      prevCode = -1;
      continue;
    }
    if (code === endCode) {
      break;
    }

    if (prevCode === -1) {
      if (code < clearCode) {
        output[outIdx++] = code;
        firstChar = code;
        prevCode = code;
      }
      continue;
    }

    let inCode = code;
    let stackTop = 0;

    if (code >= nextCode) {
      if (code > nextCode) break;
      stack[stackTop++] = firstChar;
      inCode = prevCode;
    }

    while (inCode >= clearCode) {
      if (inCode >= 4096 || stackTop >= 4096) return;
      stack[stackTop++] = suffix[inCode];
      inCode = prefix[inCode];
    }

    firstChar = inCode;
    stack[stackTop++] = inCode;

    while (stackTop > 0 && outIdx < pixelCount) {
      output[outIdx++] = stack[--stackTop];
    }

    if (nextCode < 4096) {
      prefix[nextCode] = prevCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode > codeMask && codeSize < 12) {
        codeSize++;
        codeMask = (1 << codeSize) - 1;
      }
    }

    prevCode = code;
  }
}

function createFallbackGifPlayer(
  buffer: ArrayBuffer,
  slices: SplicedGifSlices
): GifFramePlayer {
  const bytes = new Uint8Array(buffer);
  const logicalWidth = readUint16LE(bytes, 6);
  const packed = bytes[10];
  let pos = 13;

  let globalColorTable = new Uint8Array(0);
  if (packed & 0x80) {
    const tableSize = 1 << ((packed & 0x07) + 1);
    globalColorTable = bytes.subarray(pos, pos + tableSize * 3);
    pos += tableSize * 3;
  }

  const frames: ParsedGifFrame[] = [];
  let pendingDelayMs = 40;
  let pendingTransparentIndex = -1;

  while (pos < bytes.length) {
    const sentinel = bytes[pos++];
    if (sentinel === 0x21) {
      const label = bytes[pos++];
      if (label === 0xf9 && bytes[pos] === 4) {
        const gceFlags = bytes[pos + 1];
        const delayCs = readUint16LE(bytes, pos + 2);
        pendingDelayMs = delayCs > 0 ? delayCs * 10 : 40;
        pendingTransparentIndex = gceFlags & 0x01 ? bytes[pos + 4] : -1;
        pos += 6;
      } else {
        pos = skipSubBlocks(bytes, pos);
      }
    } else if (sentinel === 0x2c) {
      const left = readUint16LE(bytes, pos);
      const top = readUint16LE(bytes, pos + 2);
      const width = readUint16LE(bytes, pos + 4);
      const height = readUint16LE(bytes, pos + 6);
      const imgFlags = bytes[pos + 8];
      pos += 9;

      let colorTable = globalColorTable;
      if (imgFlags & 0x80) {
        const localSize = 1 << ((imgFlags & 0x07) + 1);
        colorTable = bytes.subarray(pos, pos + localSize * 3);
        pos += localSize * 3;
      }

      const lzwMinCodeSize = bytes[pos++];
      const dataOffset = pos;
      pos = skipSubBlocks(bytes, pos);

      frames.push({
        left,
        top,
        width,
        height,
        interlaced: Boolean(imgFlags & 0x40),
        delayMs: pendingDelayMs,
        transparentIndex: pendingTransparentIndex,
        colorTable,
        lzwMinCodeSize,
        dataOffset,
      });

      pendingDelayMs = 40;
      pendingTransparentIndex = -1;
    } else if (sentinel === 0x3b) {
      break;
    } else {
      break;
    }
  }

  if (frames.length === 0) {
    throw new Error("GIF contained no decodable frames.");
  }

  const outWidth = slices.width || logicalWidth;
  const outHeight = slices.topHeight + slices.bottomHeight;
  const topEndY = slices.topStartY + slices.topHeight;
  const bottomEndY = slices.bottomStartY + slices.bottomHeight;
  const rgba = new Uint8ClampedArray(outWidth * outHeight * 4);
  const imageData = new ImageData(rgba, outWidth, outHeight);
  let indexBuf = new Uint8Array(outWidth * Math.max(1, frames[0].height));

  const mapSourceYToDestY = (srcY: number): number => {
    if (srcY >= slices.topStartY && srcY < topEndY) {
      return srcY - slices.topStartY;
    }
    if (srcY >= slices.bottomStartY && srcY < bottomEndY) {
      return slices.topHeight + (srcY - slices.bottomStartY);
    }
    return -1;
  };

  return {
    frameCount: frames.length,
    frameDelayMs: frames[0].delayMs || 40,
    renderFrame(frameIndex, ctx) {
      const frame = frames[frameIndex % frames.length];
      const pixelCount = frame.width * frame.height;
      if (indexBuf.length < pixelCount) {
        indexBuf = new Uint8Array(pixelCount);
      }

      rgba.fill(0);
      decodeLzw(
        bytes,
        frame.dataOffset,
        frame.lzwMinCodeSize,
        pixelCount,
        indexBuf
      );

      const palette = frame.colorTable;
      const transparentIdx = frame.transparentIndex;

      const writeRow = (localY: number, bufferRow: number) => {
        const destY = mapSourceYToDestY(frame.top + localY);
        if (destY < 0) return;

        const srcRowStart = bufferRow * frame.width;
        const dstRowStart = destY * outWidth;
        for (let x = 0; x < frame.width; x++) {
          const destX = frame.left + x;
          if (destX < 0 || destX >= outWidth) continue;
          const colorIdx = indexBuf[srcRowStart + x];
          if (colorIdx === transparentIdx) continue;
          const pOff = colorIdx * 3;
          if (pOff + 2 >= palette.length) continue;
          const dOff = (dstRowStart + destX) * 4;
          rgba[dOff] = palette[pOff];
          rgba[dOff + 1] = palette[pOff + 1];
          rgba[dOff + 2] = palette[pOff + 2];
          rgba[dOff + 3] = 255;
        }
      };

      if (frame.interlaced) {
        let bufferRow = 0;
        for (let pass = 0; pass < 4; pass++) {
          for (
            let y = INTERLACE_OFFSETS[pass];
            y < frame.height;
            y += INTERLACE_STEPS[pass]
          ) {
            writeRow(y, bufferRow++);
          }
        }
      } else {
        for (let y = 0; y < frame.height; y++) {
          writeRow(y, y);
        }
      }

      ctx.putImageData(imageData, 0, 0);
    },
    dispose() {
      // No external resources to release
    },
  };
}

export async function createSplicedGifPlayer(
  url: string,
  slices: SplicedGifSlices,
  signal?: AbortSignal
): Promise<GifFramePlayer> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Failed to load GIF (${res.status})`);
  }
  const buffer = await res.arrayBuffer();
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  const NativeDecoder = (
    globalThis as unknown as { ImageDecoder?: NativeImageDecoderCtor }
  ).ImageDecoder;

  if (typeof NativeDecoder === "function") {
    let decoder: NativeImageDecoder | null = null;
    try {
      decoder = new NativeDecoder({ data: buffer.slice(0), type: "image/gif" });
      await decoder.completed;
      const frameCount = decoder.tracks.selectedTrack?.frameCount ?? 0;
      if (frameCount > 0) {
        const first = await decoder.decode({ frameIndex: 0 });
        const rawDurationUs = first.image.duration ?? 40_000;
        first.image.close?.();
        const frameDelayMs = Math.max(16, rawDurationUs / 1000);
        const outHeight = slices.topHeight + slices.bottomHeight;
        const activeDecoder = decoder;

        return {
          frameCount,
          frameDelayMs,
          async renderFrame(frameIndex, ctx) {
            const safeIdx =
              ((frameIndex % frameCount) + frameCount) % frameCount;
            const decoded = await activeDecoder.decode({ frameIndex: safeIdx });
            try {
              ctx.clearRect(0, 0, slices.width, outHeight);
              ctx.drawImage(
                decoded.image,
                0,
                slices.topStartY,
                slices.width,
                slices.topHeight,
                0,
                0,
                slices.width,
                slices.topHeight
              );
              ctx.drawImage(
                decoded.image,
                0,
                slices.bottomStartY,
                slices.width,
                slices.bottomHeight,
                0,
                slices.topHeight,
                slices.width,
                slices.bottomHeight
              );
            } finally {
              decoded.image.close?.();
            }
          },
          dispose() {
            try {
              activeDecoder.close();
            } catch {
              // Ignore close errors
            }
          },
        };
      }
      decoder.close();
    } catch {
      try {
        decoder?.close();
      } catch {
        // Ignore close errors
      }
      // Fall through to pure-TS GIF89a decoder
    }
  }

  return createFallbackGifPlayer(buffer, slices);
}
