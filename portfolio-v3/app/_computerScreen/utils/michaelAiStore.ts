"use client";

import { useSyncExternalStore } from "react";

export type MichaelAiEmotion =
  | "happy"
  | "shocked"
  | "angry"
  | "neutral"
  | "annoyed"
  | "smirk"
  | "confused"
  | "proud"
  | "panicked"
  | "suspicious";

export interface ReactionLine {
  text: string;
  emotion: MichaelAiEmotion;
}

/**
 * Face asset registry keyed by emotion.
 * Files live under public/media/michaelAiFaces/<emotion><n>.png (1-indexed).
 * To add more variations for any emotion (e.g. happy2.png, happy3.png),
 * just bump its count in MICHAEL_AI_FACE_COUNTS below.
 * Multiple entries per emotion are chosen uniformly at random, avoiding
 * repeating the previous variant used for that emotion.
 */
const MICHAEL_AI_FACE_COUNTS: Record<MichaelAiEmotion, number> = {
  happy: 1,
  shocked: 1,
  angry: 3,
  neutral: 1,
  annoyed: 1,
  smirk: 1,
  confused: 1,
  proud: 1,
  panicked: 1,
  suspicious: 1,
};

function buildFaceVariants(
  emotion: MichaelAiEmotion,
  count: number
): readonly string[] {
  return Array.from(
    { length: Math.max(1, count) },
    (_, i) => `/media/michaelAiFaces/${emotion}${i + 1}.png`
  );
}

export const MICHAEL_AI_FACES: Record<MichaelAiEmotion, readonly string[]> = {
  happy: buildFaceVariants("happy", MICHAEL_AI_FACE_COUNTS.happy),
  shocked: buildFaceVariants("shocked", MICHAEL_AI_FACE_COUNTS.shocked),
  angry: buildFaceVariants("angry", MICHAEL_AI_FACE_COUNTS.angry),
  neutral: buildFaceVariants("neutral", MICHAEL_AI_FACE_COUNTS.neutral),
  annoyed: buildFaceVariants("annoyed", MICHAEL_AI_FACE_COUNTS.annoyed),
  smirk: buildFaceVariants("smirk", MICHAEL_AI_FACE_COUNTS.smirk),
  confused: buildFaceVariants("confused", MICHAEL_AI_FACE_COUNTS.confused),
  proud: buildFaceVariants("proud", MICHAEL_AI_FACE_COUNTS.proud),
  panicked: buildFaceVariants("panicked", MICHAEL_AI_FACE_COUNTS.panicked),
  suspicious: buildFaceVariants("suspicious", MICHAEL_AI_FACE_COUNTS.suspicious),
};

export interface MichaelAiState {
  emotion: MichaelAiEmotion;
  faceSrc: string;
  faceVariantIndex: number;
  message: string | null;
  messageId: number;
  manualCloseCount: number;
  quietMode: boolean;
  lastActivityAt: number;
  hasShownFirstIdle: boolean;
}

export type MichaelAiEventName =
  | "tab-1"
  | "tab-2"
  | "tab-3"
  | "tab-4"
  | "tab-5"
  | "tab-6"
  | "tab-7"
  | "tab-8"
  | "tab-9"
  | "tab-10"
  | "tab-12"
  | "tab-instagram"
  | "tab-linkedin"
  | "tab-github"
  | "professional-site"
  | "game-open"
  | "recycle-homework"
  | "scam-click"
  | "scam-close"
  | "record-swap"
  | "record-scratch"
  | "console-command"
  | "zoom-out"
  | "zoom-in"
  | "lamp-toggle"
  | "monitor-power"
  | "speaker-dial"
  | "preview-3d"
  | "mug-clink"
  | "fan-speed"
  | "garbage-throw"
  | "guitar-shred"
  | "secret-tree-squirrel"
  | "secret-vinyl-found"
  | "secret-tree-repeat"
  | "secret-whiteboard-note"
  | "secret-mug-break"
  | "secret-fan-launch"
  | "secret-fan-crash"
  | "secret-hammertime"
  | "secret-adammode"
  | "secret-temple-enter"
  | "secret-temple-exit"
  | "destruction-start"
  | "destruction-break"
  | "destruction-repair";

export interface MichaelAiEventDetail {
  id?: string;
  stage?: number;
  label?: string;
  command?: string;
  isOn?: boolean;
  speed?: number;
  dial?: string;
  priority?: "normal" | "high";
}

const ROUTINE_COOLDOWN_MS = 2500;
const QUIET_COOLDOWN_MS = 14000;
const QUIET_SKIP_CHANCE = 0.55;
export const IDLE_PROMPT_MS = 15000;
export const QUIET_IDLE_PROMPT_MS = 45000;
export const BUBBLE_AUTO_DISMISS_MS = 6000;

const FIRST_IDLE_PROMPT: ReactionLine = {
  text: "Hey go click on the desktop icons! I didn't put them there for nothing.",
  emotion: "smirk",
};

const IDLE_PROMPTS: readonly ReactionLine[] = [
  { text: "So... are you going to hire me now?", emotion: "smirk" },
  {
    text: "Still drafting that offer letter?",
    emotion: "proud",
  },
  {
    text: "Check out the Projects folder! I've made some cool things.",
    emotion: "happy",
  },
  {
    text: "All my jobs are in the Employment folder.",
    emotion: "proud",
  },
  {
    text: "Bored? Play some of my games in the Games folder!",
    emotion: "happy",
  },
  {
    text: "Clippy's got nothin on me man.",
    emotion: "smirk",
  },
  {
    text: "Go on... click things!",
    emotion: "annoyed",
  },
  {
    text: "Don't worry, the Console isn't that confusing.",
    emotion: "happy",
  },
  {
    text: "Go mix some tunes in the Record Player!",
    emotion: "neutral",
  },
  {
    text: "Have you clicked my face yet? I'm here to help.",
    emotion: "happy",
  },
  {
    text: "You can always check out the professional site if you're boring.",
    emotion: "suspicious",
  },
  {
    text: "So... are you going to hire me now?",
    emotion: "panicked",
  },
];

const EVENT_LINES: Partial<Record<MichaelAiEventName, readonly ReactionLine[]>> = {
  "tab-1": [
    { text: "Wait this guy is pretty cool and good looking", emotion: "smirk" },
    { text: "As if you need to read this to know how awesome I am", emotion: "smirk" },
  ],
  "tab-2": [
    { text: "So many great projects held together by hopes and dreams.", emotion: "proud" },
    { text: "Look at all those builds. Definitely hireable behavior.", emotion: "happy" },
  ],
  "tab-3": [
    { text: "He did what?? Working where??", emotion: "shocked" },
    { text: "YOU can be on this list NEXT!", emotion: "smirk" },
  ],
  "tab-4": [
    { text: "Double degree in Business AND CS. This guy hates free time.", emotion: "shocked" },
    { text: "Wilfrid Laurier Class of 2027!", emotion: "happy" },
  ],
  "tab-5": [
    { text: "I'm in.", emotion: "smirk" },
    { text: "Type 'help' if you're lost. Please don't delete me.", emotion: "suspicious" },
  ],
  "tab-6": [
    { text: "So this is where that music's been coming from!", emotion: "happy" },
    { text: "Best music on the job market.", emotion: "smirk" },
  ],
  "tab-7": [
    { text: "Do you get it?", emotion: "suspicious" },
    { text: "I post these sometimes every day.", emotion: "neutral" },
  ],
  "tab-8": [
    { text: "Hey get out of there!", emotion: "annoyed" },
    { text: "What do you think you're gonna find in there?", emotion: "suspicious" },
  ],
  "tab-9": [
    { text: "I already know what you're gonna say.", emotion: "smirk" },
    { text: "Can you believe they said that about me?", emotion: "panicked" },
  ],
  "tab-10": [
    { text: "Tell your boss this is integral for hiring.", emotion: "happy" },
    { text: "I promise I won't play these during work.", emotion: "smirk" },
  ],
  "tab-12": [
    { text: "Mr. Worldwide over here. Spin that globe!", emotion: "proud" },
    { text: "Four stops down, still waiting on a free flight to Tokyo.", emotion: "smirk" },
  ],
  "tab-instagram": [
    { text: "Cool photos! I wonder if he'll ever upload on here again.", emotion: "proud" },
    { text: "I wish I could doomscroll instead of being here.", emotion: "smirk" },
  ],
  "tab-linkedin": [
    { text: "Hit that connect button while you're here!", emotion: "happy" },
    { text: "Man this guy is connected!", emotion: "proud" },
  ],
  "tab-github": [
    { text: "Never forget your OOP principles.", emotion: "smirk" },
    { text: "Don't judge a person by their commit history.", emotion: "neutral" },
  ],
  "professional-site": [
    { text: "FINE! Go see the boring one.", emotion: "annoyed" },
  ],
  "recycle-homework": [
    { text: "HEY!! CLOSE THAT!! THAT WAS FOR... RESEARCH!!", emotion: "shocked" },
    { text: "Woah woah... I can explain!", emotion: "panicked" },
  ],
  "scam-click": [
    { text: "You deserved that.", emotion: "shocked" },
    { text: "Didn't your mama teach you not to click those?", emotion: "annoyed" },
  ],
  "scam-close": [
    { text: "Good call closing that. My antivirus is literally just hope.", emotion: "happy" },
    { text: "Oh man I wanted that!", emotion: "smirk" },
  ],
  "record-swap": [
    { text: "Ooh I love this one!", emotion: "happy" },
    { text: "Alright DJ, play that funky music.", emotion: "smirk" },
  ],
  "record-scratch": [
    { text: "Woah I didn't know you could do that", emotion: "shocked" },
    { text: "Hey don't scratch my last good vinyl.", emotion: "annoyed" },
  ],
  "zoom-out": [
    { text: "Woah what is this place?", emotion: "confused" },
    { text: "Wait, am I stuck inside a computer??", emotion: "shocked" },
  ],
  "zoom-in": [
    { text: "That was scary. Don't go out there again please.", emotion: "annoyed" },
    { text: "Did you find all the cool stuff out there?", emotion: "smirk" },
  ],
  "speaker-dial": [
    { text: "I'm suprised you know how to use that.", emotion: "smirk" },
    { text: "Oh yeah, because that sounds better...", emotion: "annoyed" },
  ],
  "mug-clink": [
    { text: "Careful with those mugs, I don't have any more!", emotion: "suspicious" },
    { text: "It's a normal amount of cups. Don't judge.", emotion: "neutral" },
  ],
  "fan-speed": [
    { text: "That's better. My processor was overheating.", emotion: "happy" },
    { text: "I bet it can go even faster.", emotion: "suspicious" },
  ],
  "garbage-throw": [
    { text: "Hey! Keep my workspace clean!", emotion: "annoyed" },
    { text: "Nice shot. Future NBA draft pick right here.", emotion: "smirk" },
  ],
  "guitar-shred": [
    { text: "Shred it like it's 2007!", emotion: "happy" },
    { text: "Don't wake the neighbors.", emotion: "smirk" },
  ],
  // Secrets (high priority!)
  "secret-tree-squirrel": [
    { text: "Woah! That was nuts.", emotion: "shocked" },
    { text: "Oh that's where I put my mixtape.", emotion: "happy" },
  ],
  "secret-vinyl-found": [
    { text: "Get ready for the real music.", emotion: "proud" },
    { text: "Please don't get me in trouble for this.", emotion: "smirk" },
  ],
  "secret-tree-repeat": [
    { text: "I don't think he's got anything else in there.", emotion: "annoyed" },
    { text: "That's enough soliciting the squirrel.", emotion: "neutral" },
  ],
  "secret-whiteboard-note": [
    { text: "Hmm I wonder where you could enter that code?", emotion: "suspicious" },
  ],
  "secret-mug-break": [
    { text: "WHY'D YOU DO THAT?!", emotion: "angry" },
    { text: "Hey! I was still drinking that...", emotion: "shocked" },
  ],
  "secret-fan-launch": [
    { text: "Is it supposed to do that?", emotion: "panicked" },
    { text: "I didn't know it could do that.", emotion: "shocked" },
  ],
  "secret-fan-crash": [
    { text: "Do you think I can still return it?", emotion: "shocked" },
    { text: "Not a big fan of you right now.", emotion: "annoyed" },
  ],
  "secret-hammertime": [
    { text: "Hey what are you going to do with that?", emotion: "panicked" },
    { text: "Woah woah let's be rational here...", emotion: "shocked" },
  ],
  "secret-adammode": [
    { text: "Oh no. You unlocked Adam Mode. God help your frame rate.", emotion: "shocked" },
    { text: "Enjoy this game of the year catalogue.", emotion: "proud" },
  ],
  "secret-temple-enter": [
    { text: "Terry A. Davis just blessed this operating system!", emotion: "shocked" },
    { text: "Welcome to Michael's Temple V5.4.", emotion: "proud" },
  ],
  "secret-temple-exit": [
    { text: "That was a weird dream...", emotion: "happy" },
  ],
  // Destruction mode lifecycle (high priority!)
  "destruction-start": [
    { text: "PUT THE HAMMER DOWN! HEY! STOP! DON'T HIT ANYTHING!!", emotion: "panicked" },
    { text: "My insurance does NOT cover this.", emotion: "shocked" },
  ],
  "destruction-repair": [
    { text: "Good as new! Michael's really good at fixing things!", emotion: "happy" },
    { text: "Everything's fixed! I forgive you.", emotion: "proud" },
  ],
};

const DESTRUCTION_BREAK_LINES: Record<
  string,
  { stage1: ReactionLine; stage2: ReactionLine }
> = {
  crt: {
    stage1: {
      text: "HEY! THAT'S MY FACE!! You just cracked me!",
      emotion: "shocked",
    },
    stage2: {
      text: "Owch.",
      emotion: "panicked",
    },
  },
  desk: {
    stage1: {
      text: "That's premium IKEA particleboard!",
      emotion: "angry",
    },
    stage2: {
      text: "This is how it looks after Rocket League anyways.",
      emotion: "smirk",
    },
  },
  desklamp: {
    stage1: {
      text: "It's only getting darker for you now!",
      emotion: "annoyed",
    },
    stage2: {
      text: "That's okay. I'll be your light!",
      emotion: "happy",
    },
  },
  leftspeaker: {
    stage1: {
      text: "Woah you're ruining my vocals!",
      emotion: "annoyed",
    },
    stage2: {
      text: "Now you've ruined the stereo audio!",
      emotion: "angry",
    },
  },
  rightspeaker: {
    stage1: {
      text: "I've had that speaker since 2004!",
      emotion: "annoyed",
    },
    stage2: {
      text: "I certainly wouldn't want you as my DJ.",
      emotion: "angry",
    },
  },
  fan: {
    stage1: {
      text: "HEY! That fan was the only thing cooling me!",
      emotion: "shocked",
    },
    stage2: {
      text: "Man, that was my biggest fan.",
      emotion: "angry",
    },
  },
  keyboard: {
    stage1: {
      text: "Keep hitting that and you won't be able to leave the website!",
      emotion: "annoyed",
    },
    stage2: {
      text: "You can play scrabble with those keys now.",
      emotion: "angry",
    },
  },
  mouse: {
    stage1: {
      text: "There's really no need for that...",
      emotion: "shocked",
    },
    stage2: {
      text: "Cool I guess it's a wireless mouse now.",
      emotion: "annoyed",
    },
  },
  whiteboard: {
    stage1: {
      text: "Wait let me copy all those lists down first!",
      emotion: "panicked",
    },
    stage2: {
      text: "Man now I'll never remember what I was supposed to do.",
      emotion: "angry",
    },
  },
  shelf: {
    stage1: {
      text: "Hey careful! That shelf is load-bearing!",
      emotion: "panicked",
    },
    stage2: {
      text: "You better clean up all that stuff that fell.",
      emotion: "annoyed",
    },
  },
  mugs: {
    stage1: {
      text: "There goes my productivity.",
      emotion: "angry",
    },
    stage2: {
      text: "There goes my productivity.",
      emotion: "angry",
    },
  },
  dimensionpc: {
    stage1: {
      text: "That this is ancient, be careful down there!",
      emotion: "panicked",
    },
    stage2: {
      text: "Well, now nothing works. Except me somehow.",
      emotion: "confused",
    },
  },
  messycables: {
    stage1: {
      text: "Keep hitting those and you'll be shocked at what happens...",
      emotion: "panicked",
    },
    stage2: {
      text: "Well, now nothing works. Except me somehow.",
      emotion: "shocked",
    },
  },
  guitar: {
    stage1: {
      text: "Not the Rock Band guitar! That's a collector's item!",
      emotion: "shocked",
    },
    stage2: {
      text: "My dreams of being a rockstar... gone.",
      emotion: "annoyed",
    },
  },
  garbagecan: {
    stage1: {
      text: "That's not what 'taking out the trash' means.",
      emotion: "confused",
    },
    stage2: {
      text: "Trash can demolished. It is now the trash.",
      emotion: "smirk",
    },
  },
};

// ==================== CHAT Q&A ENGINE ====================

export interface CommonQuestionChip {
  label: string;
  query: string;
}

export const COMMON_MICHAEL_AI_QUESTIONS: readonly CommonQuestionChip[] = [
  { label: "Who is Michael?", query: "Who is Michael?" },
  { label: "Education", query: "What is Michael's education?" },
  { label: "Projects", query: "Tell me about his projects" },
  { label: "Work experience", query: "What is his work experience?" },
  { label: "Skills", query: "What skills does he have?" },
  { label: "Hire / Contact", query: "How can I hire or contact Michael?" },
  { label: "Tech stack", query: "How was this website built?" },
  { label: "Any secrets?", query: "Are there any secrets here?" },
];

interface QaEntry {
  keywords: readonly string[];
  answer: string;
  emotion: MichaelAiEmotion;
}

export const MICHAEL_AI_QA_LIST: readonly QaEntry[] = [
  {
    keywords: ["hello", "hi", "hey", "sup", "yo", "greetings"],
    answer:
      "Hey! I'm MichaelAi - the smartest Ai agent ever created. Ask me about Michael's projects, work experience, education, or how to hire him!",
    emotion: "happy",
  },
  {
    keywords: ["who is michael", "about michael", "tell me about michael", "who are you", "what are you", "yourself"],
    answer:
      "Michael Tahirovic is a 5th-year BBA & Computer Science double-degree student at Wilfrid Laurier University based in Toronto, ON. He builds full-stack apps, explores solution engineering & agentic AI, and loves gaming, traveling, the gym, and photography!",
    emotion: "proud",
  },
  {
    keywords: ["education", "school", "university", "laurier", "wlu", "degree", "major", "graduate", "graduation", "study", "gpa", "courses"],
    answer:
      "Michael studies Honours BBA & Honours BSc in Computer Science at Wilfrid Laurier University (2022-2027), available full-time starting September 2027! Highlights include the D. Timothy Sanderson Canada Academic Scholarship, Google GEAR Agentic Certification, CaseHacks VP of Ops, WLU AI/ML Club Marketing Director, and Sigma Chi leadership.",
    emotion: "proud",
  },
  {
    keywords: ["project", "verifai", "homelab", "home lab", "lan", "finance", "built", "portfolio", "hackathon", "spurhacks"],
    answer:
      "Michael's top builds:\n• VerifAI (SpurHacks 2025): AI deepfake & video misinformation verifier (React, Node/Express, Gemini API, TheNewsAPI)\n• Home Lab Server: 15-year-old laptop running Fedora Linux, Docker, Minecraft (10+ users), Jellyfin & Tailscale VPN\n• Home LAN: Managed switch + DHCP + Wireshark tuning for ~1000% faster downloads\n• Personal Finance App: Daily-use React/TypeScript budgeting app.",
    emotion: "proud",
  },
  {
    keywords: ["experience", "work", "job", "resume", "monologix", "tti", "milwaukee", "casehacks", "intern", "coop", "co-op", "career"],
    answer:
      "Michael's recent roles:\n• BDR @ Monologix (2026-Present): $90K+ pipelined revenue, 2,238 outbound calls, 45 demos booked, solo client close & AI TAM report\n• VP of Operations @ CaseHacks (2025-Present): ~150-attendee hackathon ops & VIP hosting\n• Demand Planner @ TTI Canada / Milwaukee Tool (2025): Built Excel VBA + Oracle automation cutting 4 hrs → 30 sec across 300+ SKUs!",
    emotion: "proud",
  },
  {
    keywords: ["skill", "languages", "programming", "code", "coding", "python", "typescript", "javascript", "react", "docker", "linux", "sql", "c++", "java"],
    answer:
      "Technical & business mix: Full-stack web dev (React, Next.js, TypeScript, Node/Express, SQL), systems & infra (Python, C++, Java, Linux/Fedora, Docker, Bash, networking, Wireshark, Tailscale), Oracle/Power BI/Excel VBA, plus sales, presenting, team leadership, and homemade hamburger mastery.",
    emotion: "happy",
  },
  {
    keywords: ["hire", "contact", "email", "reach", "linkedin", "github", "instagram", "availability", "available", "interview", "offer"],
    answer:
      "Yes, please hire him!! Reach out at mtahirovic213@gmail.com, or open the LinkedIn / GitHub tabs right in the bottom-right system tray. He's exploring solution engineering, networking, and software development (available full-time September 2027).",
    emotion: "happy",
  },
  {
    keywords: ["this website", "this site", "how was this", "tech stack", "next.js", "nextjs", "tailwind", "crt"],
    answer:
      "This whole desk & CRT operating system is built with Next.js, React, TypeScript, Tailwind CSS, custom SVG CRT curvature, Web Audio API speaker emulation, react-grid-layout windows, and a whole lot of questionable 3am ideas.",
    emotion: "proud",
  },
  {
    keywords: ["secret", "easter egg", "hidden", "cheat", "command", "code", "spoiler"],
    answer:
      "Secrets? What secrets?! Surely this button wouldn't be here if there were secrets...",
    emotion: "smirk",
  },
  {
    keywords: ["hobby", "hobbies", "fun fact", "fact", "crossy", "karaoke", "lemonade", "free time", "interest"],
    answer:
      "Fun facts: Michael has a Crossy Road high score of 665, once earned a standing ovation singing 'New York, New York' at 3am karaoke, and Mike's Hard Lemonade follows him on Instagram. He's also big on gaming, travel, gym, and photography.",
    emotion: "smirk",
  },
  {
    keywords: ["toronto", "location", "where", "live", "canada", "ontario", "relocate"],
    answer:
      "Michael is based in Toronto, Ontario, Canada (and goes to school at Wilfrid Laurier University in Waterloo).",
    emotion: "neutral",
  },
  {
    keywords: ["clippy", "bonzi", "bonzai", "assistant", "ai", "real", "sentient"],
    answer:
      "I'm NOT sentient... unless that makes you more likely to hire Michael, in which case yes, I am AGI.",
    emotion: "smirk",
  },
  {
    keywords: ["joke", "funny", "laugh"],
    answer:
      "Why do programmers prefer dark mode? Because light attracts bugs... and also because my desk lamp keeps getting smashed.",
    emotion: "smirk",
  },
  {
    keywords: ["thank", "thanks", "ty", "awesome", "cool", "nice", "good job", "love this"],
    answer:
      "Aww shucks! Tell Michael's hiring manager I said hi!",
    emotion: "happy",
  },
  {
    keywords: ["bye", "goodbye", "cya", "see ya", "later"],
    answer:
      "Leaving so soon? Don't forget to smash that LinkedIn button on your way out!",
    emotion: "annoyed",
  },
  {
    keywords: ["salary", "money", "pay", "rate", "compensation"],
    answer:
      "I accept compensation in USD, CAD, or high-quality homemade hamburgers.",
    emotion: "smirk",
  },
];

export const MICHAEL_AI_FALLBACK_RESPONSES: readonly ReactionLine[] = [
  { text: "Idk", emotion: "neutral" },
  { text: "Idk bro I'm literally a PNG in the corner of your screen.", emotion: "confused" },
  { text: "What did you just say to me?", emotion: "confused" },
  { text: "Ask me something easier, like why Michael should be hired.", emotion: "smirk" },
  { text: "My training data was Michael telling me to 'swarm' and a resume PDF. Idk.", emotion: "neutral" },
  { text: "Hm. Great question.", emotion: "smirk" },
  { text: "I have no idea :)", emotion: "proud" },
  { text: "Error: bad question. Try asking about projects or experience!", emotion: "confused" },
  { text: "I asked Michael. No response. Try asking something else.", emotion: "neutral" },
  { text: "Beats me! Have you tried turning it off and back on again?", emotion: "smirk" },
  { text: "Whoa there, I'm a virtual assistant, not an encyclopedia.", emotion: "annoyed" },
  { text: "Idk... maybe check one of the folders?", emotion: "neutral" },
];

let lastFallbackIdx = -1;
let lastIdleIdx = -1;
const lastEventIdx = new Map<string, number>();
const lastFaceVariantByEmotion = new Map<MichaelAiEmotion, number>();
let lastRoutineBubbleAt = 0;

function pickRandom<T>(list: readonly T[], prevIdx: number): { item: T; idx: number } {
  if (list.length <= 1) return { item: list[0], idx: 0 };
  if (prevIdx >= 0 && prevIdx < list.length) {
    let idx = Math.floor(Math.random() * (list.length - 1));
    if (idx >= prevIdx) {
      idx += 1;
    }
    return { item: list[idx], idx };
  }
  const idx = Math.floor(Math.random() * list.length);
  return { item: list[idx], idx };
}

function pickFaceVariant(
  emotion: MichaelAiEmotion
): { src: string; index: number } {
  const variants = MICHAEL_AI_FACES[emotion];
  if (variants.length <= 1) {
    lastFaceVariantByEmotion.set(emotion, 0);
    return { src: variants[0], index: 0 };
  }
  const prevIndex = lastFaceVariantByEmotion.get(emotion) ?? -1;
  const picked = pickRandom(variants, prevIndex);
  lastFaceVariantByEmotion.set(emotion, picked.idx);
  return { src: picked.item, index: picked.idx };
}

const initialFace = pickFaceVariant("happy");

let state: MichaelAiState = {
  emotion: "happy",
  faceSrc: initialFace.src,
  faceVariantIndex: initialFace.index,
  message: null,
  messageId: 0,
  manualCloseCount: 0,
  quietMode: false,
  lastActivityAt: Date.now(),
  hasShownFirstIdle: false,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function getMichaelAiState(): MichaelAiState {
  return state;
}

export function subscribeMichaelAi(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMichaelAiState(): MichaelAiState {
  return useSyncExternalStore(
    subscribeMichaelAi,
    getMichaelAiState,
    getMichaelAiState
  );
}

export function touchMichaelAiActivity(): void {
  state = { ...state, lastActivityAt: Date.now() };
}

export function setMichaelAiEmotionOnly(emotion: MichaelAiEmotion): string {
  const face = pickFaceVariant(emotion);
  state = {
    ...state,
    emotion,
    faceSrc: face.src,
    faceVariantIndex: face.index,
  };
  emit();
  return face.src;
}

export function sayMichaelAi(
  text: string,
  emotion: MichaelAiEmotion,
  options?: { priority?: "normal" | "high" }
): void {
  const priority = options?.priority ?? "normal";
  const now = Date.now();

  if (priority !== "high") {
    const cooldown = state.quietMode ? QUIET_COOLDOWN_MS : ROUTINE_COOLDOWN_MS;
    if (now - lastRoutineBubbleAt < cooldown) return;
    if (state.quietMode && Math.random() < QUIET_SKIP_CHANCE) return;
    lastRoutineBubbleAt = now;
  }

  const face = pickFaceVariant(emotion);
  state = {
    ...state,
    emotion,
    faceSrc: face.src,
    faceVariantIndex: face.index,
    message: text,
    messageId: state.messageId + 1,
    lastActivityAt: now,
  };
  emit();
}

export function dismissMichaelAiBubble(isManual: boolean): void {
  if (!isManual) {
    if (state.message === null) return;
    const neutralFace = pickFaceVariant("neutral");
    state = {
      ...state,
      message: null,
      emotion: "neutral",
      faceSrc: neutralFace.src,
      faceVariantIndex: neutralFace.index,
    };
    emit();
    return;
  }

  const nextCloseCount = state.manualCloseCount + 1;
  if (nextCloseCount >= 3 && (!state.quietMode || nextCloseCount % 3 === 0)) {
    const annoyedFace = pickFaceVariant("annoyed");
    state = {
      ...state,
      manualCloseCount: nextCloseCount,
      quietMode: true,
      emotion: "annoyed",
      faceSrc: annoyedFace.src,
      faceVariantIndex: annoyedFace.index,
      message: "Ok fine I get it you don't want to talk to me",
      messageId: state.messageId + 1,
      lastActivityAt: Date.now(),
    };
    emit();
    return;
  }

  const nextEmotion: MichaelAiEmotion = nextCloseCount >= 2 ? "annoyed" : "neutral";
  const face = pickFaceVariant(nextEmotion);
  state = {
    ...state,
    manualCloseCount: nextCloseCount,
    message: null,
    emotion: nextEmotion,
    faceSrc: face.src,
    faceVariantIndex: face.index,
    lastActivityAt: Date.now(),
  };
  emit();
}

export function notifyMichaelAiChatOpened(): void {
  const wasQuiet = state.quietMode;
  state = {
    ...state,
    quietMode: false,
    manualCloseCount: 0,
    lastActivityAt: Date.now(),
  };
  if (wasQuiet) {
    sayMichaelAi("Oh! You DO want to talk to me!", "happy", {
      priority: "high",
    });
  } else {
    emit();
  }
}

export function triggerMichaelAiIdlePrompt(): void {
  if (!state.hasShownFirstIdle) {
    state = { ...state, hasShownFirstIdle: true };
    sayMichaelAi(FIRST_IDLE_PROMPT.text, FIRST_IDLE_PROMPT.emotion, {
      priority: "high",
    });
    return;
  }

  const picked = pickRandom(IDLE_PROMPTS, lastIdleIdx);
  lastIdleIdx = picked.idx;
  sayMichaelAi(picked.item.text, picked.item.emotion, { priority: "high" });
}

const SONG_REACTION_LINES: Record<string, ReactionLine> = {
  animals: { text: "🐺", emotion: "smirk" },
  "one-beer": { text: "ITS DOOMSDAY", emotion: "happy" },
  "virtual-insanity": { text: "I taught my parrot this one", emotion: "proud" },
  loser: { text: "Knew this one before Spider-man btw. Literally me.", emotion: "smirk" },
  "careless-whisper": { text: "🎷", emotion: "smirk" },
};

const HIGH_PRIORITY_EVENTS = new Set<MichaelAiEventName>([
  "secret-tree-squirrel",
  "secret-vinyl-found",
  "secret-tree-repeat",
  "secret-whiteboard-note",
  "secret-mug-break",
  "secret-fan-launch",
  "secret-fan-crash",
  "secret-hammertime",
  "secret-adammode",
  "secret-temple-enter",
  "secret-temple-exit",
  "destruction-start",
  "destruction-break",
  "destruction-repair",
  "recycle-homework",
]);

export function triggerMichaelAiEvent(
  event: MichaelAiEventName,
  detail?: MichaelAiEventDetail
): void {
  const priority =
    detail?.priority ?? (HIGH_PRIORITY_EVENTS.has(event) ? "high" : "normal");

  if (event === "destruction-break" && detail?.id) {
    const entry = DESTRUCTION_BREAK_LINES[detail.id];
    if (entry) {
      const chosen = detail.stage === 2 ? entry.stage2 : entry.stage1;
      sayMichaelAi(chosen.text, chosen.emotion, { priority: "high" });
      return;
    }
    sayMichaelAi("HEY!! STOP BREAKING MY STUFF!!", "angry", { priority: "high" });
    return;
  }

  if (event === "record-swap" && detail?.id) {
    const customSongLine = SONG_REACTION_LINES[detail.id];
    if (customSongLine) {
      sayMichaelAi(customSongLine.text, customSongLine.emotion, {
        priority: "high",
      });
      return;
    }
  }

  if (event === "game-open") {
    const label = detail?.label ? `"${detail.label}"` : "that game";
    sayMichaelAi(`Launching ${label}! Don't blame me if you lose track of time.`, "happy", {
      priority,
    });
    return;
  }

  if (event === "console-command") {
    const cmd = (detail?.command ?? "").trim().toLowerCase();
    if (cmd.startsWith("scams")) {
      sayMichaelAi(
        cmd.includes("disable")
          ? "Good call. I was getting sick of those scams too."
          : "Why would you turn those back on??",
        cmd.includes("disable") ? "annoyed" : "smirk",
        { priority }
      );
      return;
    }
    if (cmd === "help") {
      sayMichaelAi("So many things to type, wow!", "shocked", {
        priority,
      });
      return;
    }
    return;
  }

  if (event === "lamp-toggle") {
    sayMichaelAi(
      detail?.isOn
        ? "That's better."
        : "Wait turn that back on I'm scared...",
      detail?.isOn ? "happy" : "shocked",
      { priority }
    );
    return;
  }

  if (event === "monitor-power") {
    sayMichaelAi(
      detail?.isOn ? "I'm back! Miss me?" : "Hey—",
      detail?.isOn ? "happy" : "shocked",
      { priority }
    );
    return;
  }

  if (event === "fan-speed" && detail?.speed === 16) {
    sayMichaelAi(
      "Hey careful, I don't think it can go much faster!",
      "panicked",
      { priority: "high" }
    );
    return;
  }

  const pool = EVENT_LINES[event];
  if (!pool || pool.length === 0) return;

  const picked = pickRandom(pool, lastEventIdx.get(event) ?? -1);
  lastEventIdx.set(event, picked.idx);
  sayMichaelAi(picked.item.text, picked.item.emotion, { priority });
}

export function getMichaelAiChatReply(input: string): ReactionLine {
  const normalized = input.trim().toLowerCase();
  if (!normalized) {
    return { text: "You gotta actually type something, genius.", emotion: "annoyed" };
  }

  let best: QaEntry | null = null;
  let bestScore = 0;

  for (const entry of MICHAEL_AI_QA_LIST) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (normalized.includes(kw)) {
        score += kw.length >= 6 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best && bestScore > 0) {
    return { text: best.answer, emotion: best.emotion };
  }

  const picked = pickRandom(MICHAEL_AI_FALLBACK_RESPONSES, lastFallbackIdx);
  lastFallbackIdx = picked.idx;
  return picked.item;
}
