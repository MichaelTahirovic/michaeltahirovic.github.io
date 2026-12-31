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

interface CuratedHiddenEntry {
  filename: string;
  track: Omit<Track, "src">;
}

const CURATED_HIDDEN_ENTRIES: readonly CuratedHiddenEntry[] = [
  {
    filename: "Chicago.mp3",
    track: {
      id: "chicago",
      title: "Chicago",
      artist: "Michael Jackson",
      labelColor: "#dc2626",
    },
  },
  {
    filename:
      "George Michael - George Michael - Careless Whisper (Official Video).mp3",
    track: {
      id: "careless-whisper",
      title: "Careless Whisper",
      artist: "George Michael",
      labelColor: "#9333ea",
    },
  },
  {
    filename: "Jamiroquai - Virtual Insanity (Official Video).mp3",
    track: {
      id: "virtual-insanity",
      title: "Virtual Insanity",
      artist: "Jamiroquai",
      labelColor: "#0284c7",
    },
  },
  {
    filename: "MF DOOM One Beer Official Video.mp3",
    track: {
      id: "one-beer",
      title: "One Beer",
      artist: "MF DOOM",
      labelColor: "#16a34a",
    },
  },
  {
    filename: "Maroon 5 - Animals (Lyric Video).mp3",
    track: {
      id: "animals",
      title: "Animals",
      artist: "Maroon 5",
      labelColor: "#b91c1c",
    },
  },
  {
    filename: "OZZY OSBOURNE - _Dreamer_ (Official Video).mp3",
    track: {
      id: "dreamer",
      title: "Dreamer",
      artist: "Ozzy Osbourne",
      labelColor: "#6d28d9",
    },
  },
  {
    filename: "Ricky Martin - She Bangs (Official English Version).mp3",
    track: {
      id: "she-bangs",
      title: "She Bangs",
      artist: "Ricky Martin",
      labelColor: "#ea580c",
    },
  },
  {
    filename:
      "Somewhere I Belong (Official Music Video) [4K UPGRADE] \u2013 Linkin Park.mp3",
    track: {
      id: "somewhere-i-belong",
      title: "Somewhere I Belong",
      artist: "Linkin Park",
      labelColor: "#0891b2",
    },
  },
  {
    filename: "Soundgarden - Black Hole Sun.mp3",
    track: {
      id: "black-hole-sun",
      title: "Black Hole Sun",
      artist: "Soundgarden",
      labelColor: "#ca8a04",
    },
  },
  {
    filename: "Tame Impala - Loser (Official Video).mp3",
    track: {
      id: "loser",
      title: "Loser",
      artist: "Tame Impala",
      labelColor: "#7c3aed",
    },
  },
  {
    filename: "The Weeknd Cry For Me Audio.mp3",
    track: {
      id: "cry-for-me",
      title: "Cry For Me",
      artist: "The Weeknd",
      labelColor: "#be123c",
    },
  },
];

const CURATED_BY_FILENAME = new Map<string, Omit<Track, "src">>(
  CURATED_HIDDEN_ENTRIES.map((entry) => [
    entry.filename.toLowerCase(),
    entry.track,
  ])
);

const CURATED_FALLBACK_TRACKS: Track[] = CURATED_HIDDEN_ENTRIES.map(
  (entry) => ({
    ...entry.track,
    src: `/music/hiddenMusic/${encodeURIComponent(entry.filename)}`,
  })
);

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

    if (files.length === 0) {
      return NextResponse.json({ tracks: CURATED_FALLBACK_TRACKS });
    }

    const tracks: Track[] = files.map((filename, index) => {
      const src = `/music/hiddenMusic/${encodeURIComponent(filename)}`;
      const curated = CURATED_BY_FILENAME.get(filename.toLowerCase());
      if (curated) {
        return { ...curated, src };
      }
      return {
        id: filenameToId(filename),
        title: filenameToTitle(filename),
        artist: "Unknown Artist",
        src,
        labelColor: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
      };
    });

    return NextResponse.json({ tracks });
  } catch {
    // On Cloudflare Workers, public/ is served from ASSETS and not on local fs
    return NextResponse.json({ tracks: CURATED_FALLBACK_TRACKS });
  }
}
