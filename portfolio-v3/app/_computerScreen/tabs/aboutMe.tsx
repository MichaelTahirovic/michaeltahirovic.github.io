"use client";

import { useEffect, useState } from "react";
import {
  formatVisitorCount,
  recordAndFetchVisitorCount,
} from "@/app/_computerScreen/utils/visitorCounter";

// ============================================================================
// EDIT YOUR INFO HERE!
// Replace any of the [Bracketed Template Text] below with your real details.
// ============================================================================
const PROFILE = {
  name: "Michael Tahirovic",
  nickname: "Michael T.",
  headline: "WAIT... YOU JUST UNLOCKED MICHAEL!!",
  subheadline: "100% AUTHENTIC SOFTWARE ENGINEER & BUSINESSMAN (NO SCAM!!)",
  photo: "/media/aboutMe/mike.jpeg",
  photoBadge: "HOT NEW PROFILE!!",
  marqueeText:
    "★ CONGRATULATIONS!! YOU ARE THE 1,000,000th VISITOR!! ★ CLAIM YOUR FREE MICHAEL BIO BELOW ★ NO CREDIT CARD NEEDED ★ CERTIFIED 100% Y2K COMPLIANT ★",
  bio: [
    "Hey! I'm Michael Tahirovic, a fifth year business administration and computer science double degree student at Wilfrid Laurier University. I'm a big nerd with a passion for technology, innovation, and exploring the creative depths of the human mind.",
    "Right now, I'm exploring opportunities in solution engineering, networking, and software development, especially with agentic infrastructure. I'm always on the lookout for new opportunities to learn, grow, and make a positive impact in the world. When I'm not coding or studying, you can usually find me at the gym, playing video games, listening to music, or making some other random crazy thing.",
  ],
  quickFacts: [
    { label: "OCCUPATION", value: "Business Development Representative @ Monologix" },
    { label: "BASED IN", value: "Toronto, ON" },
    { label: "EDUCATION", value: "BBA & CS @ Wilfrid Laurier University" },
    { label: "HOBBIES", value: "Gaming, Traveling, Gym, Photography" },
  ],
  skills: [
    "Full Stack Web Development",
    "Ambitious Problem Solving",
    "Team Leadership & Collaboration",
    "Creative Design Thinking",
    "Presentation & Communication",
    "Homemade Hamburger Mastery",
  ],
  funFacts: [
    "Michael has a high score of 665 in Crossy Road.",
    "Michael once received a standing ovation for his interpretation of 'The Theme from New York, New York' during a 3am karaoke session at a conference in New York.",
    "Mike's Hard Lemonade follows Michael on his personal Instagram account.",
    "Michael has reached max trophies in Clash Royale and has been playing since 2016.",
    "Michael loves to swim and has won several medals in competitive swimming. His favourite stroke is butterfly.",
    "Michael's favourite video game is Splitgate, a niche indie game mixing Halo, and Portal. Titanfall 2 is his favourite game that is still active.",
    "Michael's favourite programming language is C. (Don't ask him to write anything in it though.)",
    "Michael loves helping people, whether friends and family, through social clubs like Me to We, Key Club, and Enactus, or a random stranger to make their day better.",
    "Michael is half Bosnian, a quarter German, and a quarter Newfie!",
    "Michael has starred in several student films, even taking lead in one, considers acting a fun hobby.",
    "Michael loves nature, especially animals! He has been an earth ranger, loves dogs, and wants to push for climate initiatives whenever possible.",
    "Michael is the most popular Instagram Notes influencer in the world. (That he knows of.)",
    "Michael is proud of you for looking at all these fun facts :)",
  ],
  links: [
    { label: "GITHUB!!", href: "https://github.com/MichaelTahirovic", socialTabId: "tab-github" },
    {
      label: "LINKEDIN!!",
      href: "https://www.linkedin.com/in/michaeltahirovic/",
      socialTabId: "tab-linkedin",
    },
    { label: "EMAIL ME!!", href: "mailto:mtahirovic213@gmail.com", socialTabId: undefined },
  ],
};

const SKILL_COLORS = [
  "bg-cyan-300 text-blue-950",
  "bg-lime-300 text-green-950",
  "bg-fuchsia-400 text-white",
  "bg-yellow-300 text-red-700",
];

function formatCountdown(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function AboutMePage({
  onOpenSocialTab,
}: {
  onOpenSocialTab?: (tabId: string) => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(299);
  const [factIndex, setFactIndex] = useState<number | null>(null);
  const [showFakeCloseAlert, setShowFakeCloseAlert] = useState(false);
  const [visitorCount, setVisitorCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void recordAndFetchVisitorCount().then((count) => {
      if (!cancelled && count !== null) {
        setVisitorCount(count);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fake spam urgency countdown (loops back to 04:59 when it hits zero)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 299));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleRevealFact = () => {
    setFactIndex((prev) =>
      prev === null ? 0 : (prev + 1) % PROFILE.funFacts.length
    );
  };

  return (
    <div
      className="@container w-full bg-[#c0c0c0] text-black win98-bevel p-1.5 space-y-2"
      style={{ fontFamily: '"Comic Sans MS", "Trebuchet MS", Arial, sans-serif' }}
    >
      {/* ================= FAKE WIN98 POP-UP SUB-BAR & MARQUEE ================= */}
      <div className="win98-bevel bg-[#d4d0c8]">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#000080] via-[#1084d0] to-[#ff00aa] px-2 py-1 text-white text-xs font-bold">
          <span className="tracking-wide drop-shadow-[1px_1px_0_#000]">
            ⚠ SYSTEM ALERT: ABOUT_{PROFILE.nickname.toUpperCase().replace(/[^A-Z0-9]/g, "")}.EXE
          </span>
          <span className="bg-black text-lime-300 font-mono px-1.5 py-0.5 win98-inset text-[11px]">
            OFFER EXPIRES IN {formatCountdown(secondsLeft)}
          </span>
        </div>

        {/* Seamless looping marquee */}
        <div className="overflow-hidden bg-black border-y-2 border-yellow-300 py-1">
          <div className="flex w-max whitespace-nowrap animate-spam-marquee text-xs font-extrabold tracking-wider text-yellow-300">
            <span className="pr-8">{PROFILE.marqueeText}</span>
            <span className="pr-8" aria-hidden="true">
              {PROFILE.marqueeText}
            </span>
          </div>
        </div>
      </div>

      {/* ================= SCREAMING BANNER HEADER ================= */}
      <div className="relative overflow-hidden border-4 border-dashed border-yellow-300 bg-gradient-to-r from-red-600 via-fuchsia-600 to-blue-700 p-3 shadow-[4px_4px_0px_#000]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1 pr-14">
            <span className="inline-block px-2 py-0.5 text-[11px] font-black uppercase tracking-widest border-2 border-black animate-spam-flash">
              ★ FREE BIO DOWNLOAD ★
            </span>
            <h1
              className="text-xl @md:text-2xl font-black uppercase leading-tight text-yellow-300 drop-shadow-[2px_2px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              {PROFILE.headline}
            </h1>
            <p className="text-xs font-extrabold text-cyan-200 drop-shadow-[1px_1px_0_#000]">
              {PROFILE.subheadline}
            </p>
          </div>

          {/* Tilted Starburst Sticker */}
          <div className="absolute right-2 top-2 @sm:static shrink-0 animate-spam-wiggle pointer-events-none select-none">
            <svg viewBox="0 0 100 100" className="w-16 h-16 drop-shadow-[2px_2px_0_#000]">
              <polygon
                points="50,2 61,20 82,10 78,31 98,38 83,53 96,71 75,75 79,95 59,86 50,99 41,86 21,95 25,75 4,71 17,53 2,38 22,31 18,10 39,20"
                fill="#ffff00"
                stroke="#ff0000"
                strokeWidth="4"
              />
              <text
                x="50"
                y="46"
                textAnchor="middle"
                fill="#ff0000"
                fontSize="14"
                fontWeight="900"
                fontFamily="Impact, sans-serif"
              >
                100%
              </text>
              <text
                x="50"
                y="63"
                textAnchor="middle"
                fill="#000080"
                fontSize="13"
                fontWeight="900"
                fontFamily="Impact, sans-serif"
              >
                REAL!!
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* ================= HERO PROFILE SECTION ================= */}
      <div className="flex flex-col @md:flex-row gap-3 bg-[#ffffcc] border-4 border-double border-blue-800 p-3 shadow-[3px_3px_0px_#000080]">
        {/* Photo frame */}
        <div className="relative shrink-0 self-center @md:self-start w-44 @md:w-48 bg-cyan-300 p-1.5 border-4 border-dashed border-red-600 shadow-[3px_3px_0px_#000]">
          <span className="absolute -top-2.5 -left-2 z-10 -rotate-6 bg-red-600 text-yellow-300 text-[10px] font-black px-1.5 py-0.5 border-2 border-yellow-300 shadow-[2px_2px_0_#000]">
            {PROFILE.photoBadge}
          </span>
          <img
            src={PROFILE.photo}
            alt={PROFILE.name}
            className="w-full aspect-[4/5] object-cover border-2 border-black"
          />
          <div className="mt-1 bg-blue-900 text-yellow-300 text-center text-[11px] font-bold py-0.5">
            ★ {PROFILE.name.toUpperCase()} ★
          </div>
        </div>

        {/* Pitch & Sample Bio */}
        <div className="flex-1 flex flex-col justify-between gap-2">
          <div className="bg-white win98-inset p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 border-b-2 border-dotted border-red-500 pb-1">
              <span className="text-xs font-black uppercase text-red-600">
                &gt;&gt; EXCLUSIVE INTERVIEW INSIDE!!
              </span>
              <span className="text-[11px] font-mono bg-yellow-200 px-1 border border-black">
                v.2004.9
              </span>
            </div>

            {PROFILE.bio.map((paragraph, idx) => (
              <p key={idx} className="text-xs @sm:text-sm leading-relaxed text-black font-medium">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="bg-yellow-300 border-2 border-black px-2 py-1 text-[11px] font-extrabold text-blue-950 flex items-center justify-between gap-2">
            <span>★ APPROVED BY 9 OUT OF 10 WEBMASTERS!!</span>
            <span className="text-red-600 underline">NO POP-UP BLOCKERS!</span>
          </div>
        </div>
      </div>

      {/* ================= SYSTEM SCAN RESULTS (QUICK FACTS) ================= */}
      <div className="win98-bevel bg-[#d4d0c8] p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-black px-2 py-1">
          <span className="text-xs font-mono font-bold text-lime-400">
            &gt;_ SYSTEM SCAN RESULTS: USER STATS
          </span>
          <span className="text-[11px] font-black px-1.5 py-0.5 bg-lime-400 text-black animate-pulse">
            ● ONLINE &amp; READY TO BUILD!!
          </span>
        </div>

        <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2">
          {PROFILE.quickFacts.map((fact) => (
            <div key={fact.label} className="win98-bevel bg-[#ece9d8] p-2">
              <div className="text-[10px] font-black uppercase tracking-wider text-blue-800">
                {fact.label}:
              </div>
              <div className="win98-inset bg-white px-2 py-1 mt-0.5 text-xs font-bold text-black">
                {fact.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================= FREE BONUS SKILLS ================= */}
      <div className="border-4 border-fuchsia-600 bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 p-2.5 shadow-[3px_3px_0px_#000]">
        <div className="text-center mb-2">
          <span className="inline-block bg-yellow-300 text-red-700 text-xs font-black uppercase px-2 py-0.5 border-2 border-black shadow-[2px_2px_0_#000]">
            ★ FREE BONUS SKILLS (NO CREDIT CARD REQUIRED!!) ★
          </span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {PROFILE.skills.map((skill, idx) => (
            <span
              key={skill}
              className={`win98-bevel px-2.5 py-1 text-xs font-black tracking-tight ${
                SKILL_COLORS[idx % SKILL_COLORS.length]
              }`}
            >
              ✓ {skill}
            </span>
          ))}
        </div>
      </div>

      {/* ================= INTERACTIVE SPAM CTA + NESTED WIN98 DIALOG ================= */}
      <div className="win98-bevel bg-[#d4d0c8] p-2.5 space-y-2.5">
        <button
          type="button"
          onClick={handleRevealFact}
          className="w-full py-2.5 px-3 bg-gradient-to-b from-lime-300 via-lime-400 to-green-500 hover:from-yellow-300 hover:to-lime-400 text-black font-black text-sm @sm:text-base uppercase tracking-wide win98-bevel shadow-[3px_3px_0px_#000] cursor-pointer transition-transform active:translate-y-0.5"
        >
          &gt;&gt;&gt; CLICK HERE FOR A FREE FUN FACT!! &lt;&lt;&lt;
        </button>

        {factIndex !== null && (
          <div className="win98-bevel bg-[#d4d0c8] shadow-[4px_4px_0px_#000]">
            <div className="flex items-center justify-between bg-[#000080] px-2 py-1 text-white text-xs font-bold">
              <span>🎉 CONGRATULATIONS!! ({factIndex + 1}/{PROFILE.funFacts.length})</span>
              <button
                type="button"
                onClick={() => setFactIndex(null)}
                className="win98-bevel bg-[#c0c0c0] text-black text-[10px] font-black px-1.5 leading-tight cursor-pointer"
                aria-label="Close fun fact dialog"
              >
                X
              </button>
            </div>
            <div className="p-3 flex flex-col @sm:flex-row items-center justify-between gap-3">
              <p className="text-xs @sm:text-sm font-bold text-black">
                {PROFILE.funFacts[factIndex]}
              </p>
              <button
                type="button"
                onClick={() => setFactIndex(null)}
                className="win98-bevel shrink-0 bg-[#d4d0c8] hover:bg-[#e5e2d5] px-5 py-1 text-xs font-bold text-black cursor-pointer"
              >
                [ OK ]
              </button>
            </div>
          </div>
        )}

        {/* Loud Link Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {PROFILE.links.map((link, idx) => {
            const buttonClass = `win98-bevel px-3 py-1.5 text-xs font-black uppercase shadow-[2px_2px_0px_#000] cursor-pointer ${
              idx === 0
                ? "bg-yellow-300 hover:bg-yellow-200 text-blue-900"
                : idx === 1
                ? "bg-cyan-300 hover:bg-cyan-200 text-black"
                : "bg-red-500 hover:bg-red-400 text-yellow-200"
            }`;

            if (link.socialTabId && onOpenSocialTab) {
              const tabId = link.socialTabId;
              return (
                <button
                  key={link.label}
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => onOpenSocialTab(tabId)}
                  className={buttonClass}
                >
                  ★ {link.label}
                </button>
              );
            }

            const isExternal = link.href.startsWith("http");
            return (
              <a
                key={link.label}
                href={link.href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className={buttonClass}
              >
                ★ {link.label}
              </a>
            );
          })}
        </div>
      </div>

      {/* ================= CHEEKY FAKE MINI-AD FOOTER ================= */}
      <div className="win98-inset bg-[#b8b4ac] p-2 space-y-2">
        {showFakeCloseAlert && (
          <div className="win98-bevel bg-yellow-200 p-2 flex flex-wrap items-center justify-between gap-2 border-2 border-red-600">
            <span className="text-xs font-black text-red-700">
              NICE TRY!! You can&apos;t close this pop-up — use the real X in the window corner! ;)
            </span>
            <button
              type="button"
              onClick={() => setShowFakeCloseAlert(false)}
              className="win98-bevel bg-[#d4d0c8] px-3 py-0.5 text-[11px] font-bold text-black cursor-pointer"
            >
              [ OK ]
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 bg-black text-lime-400 font-mono px-2 py-0.5 win98-inset">
            <span className="text-zinc-400">VISITOR #</span>
            <span className="font-bold tracking-widest">{formatVisitorCount(visitorCount)}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="border border-black bg-lime-300 px-1.5 py-0.5 text-[10px] font-black">
              100% VIRUS FREE*
            </span>
            <span className="border border-black bg-cyan-200 px-1.5 py-0.5 text-[10px] font-black">
              BEST VIEWED 800×600
            </span>
            <span className="border border-black bg-pink-300 px-1.5 py-0.5 text-[10px] font-black">
              MADE W/ ♥
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowFakeCloseAlert(true)}
            className="win98-bevel bg-[#d4d0c8] hover:bg-red-200 px-2 py-0.5 text-[10px] font-bold text-zinc-700 cursor-pointer"
          >
            Close Ad [X]
          </button>
        </div>

        <p className="text-[10px] leading-snug text-zinc-700 text-center">
          * No actual spyware included. Side effects may include mild insanity.
        </p>
      </div>
    </div>
  );
}
