import { readdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import type { Track } from "@/app/_computerScreen/tabs/recordPlayer";

const HIDDEN_MUSIC_DIR = path.join(
  process.cwd(),
  "public",
  "music",
  "hiddenMusic"
);
const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|flac)$/i;
const FALLBACK_COLORS = [
  "#e11d48",
  "#7c3aed",
  "#059669",
  "#ea580c",
  "#0284c7",
  "#ca8a04",
];

const CURATED_HIDDEN_TRACKS: Record<string, Omit<Track, "src">> = {
  "hampsterdance-song-whistle-stop-original.mp3": {
    id: "hampsterdance",
    title: "Whistle Stop (Hampster Dance)",
    artist: "Original",
    tag: "Hidden Track",
    labelColor: "#e11d48",
  },
};

function filenameToTitle(filename: string): string {
  const stem = filename.replace(AUDIO_EXT_RE, "").replace(/[-_]+/g, " ").trim();
  if (!stem) return "Untitled Track";
  return stem.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function filenameToId(filename: string): string {
  const stem = filename
    .replace(AUDIO_EXT_RE, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `hidden-${stem || "track"}`;
}

export async function GET() {
  try {
    const entries = await readdir(HIDDEN_MUSIC_DIR, { withFileTypes: true });
    const files = entries
      .filter((entry) => entry.isFile() && AUDIO_EXT_RE.test(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));

    const tracks: Track[] = files.map((filename, index) => {
      const src = `/music/hiddenMusic/${encodeURIComponent(filename)}`;
      const curated = CURATED_HIDDEN_TRACKS[filename.toLowerCase()];
      if (curated) {
        return { ...curated, src };
      }
      return {
        id: filenameToId(filename),
        title: filenameToTitle(filename),
        artist: "Hidden Crate",
        src,
        tag: "Hidden Track",
        labelColor: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
      };
    });

    return NextResponse.json({ tracks });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") {
      return NextResponse.json({ tracks: [] });
    }
    return NextResponse.json({ tracks: [] }, { status: 200 });
  }
}
