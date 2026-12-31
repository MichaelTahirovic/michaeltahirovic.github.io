"use client";

import { useEffect, useState } from "react";
import {
  formatVisitorCount,
  recordAndFetchVisitorCount,
} from "@/app/_computerScreen/utils/visitorCounter";
import {
  IPOD_BTN,
  IPOD_CARD,
  IPOD_PILL,
  IPOD_SECTION_HEADER,
} from "./ipodUi";

export type IpodSocialPlatform = "instagram" | "linkedin" | "github";

const PROFILE = {
  name: "Michael Tahirovic",
  subtitle: "Honours BBA & BSc CS • WLU",
  status: "Open to 2027 Roles",
  photo: "/media/aboutMe/mike.jpeg",
  bio: [
    "Hey! I'm Michael Tahirovic, a fifth year business administration and computer science double degree student at Wilfrid Laurier University. I'm a big nerd with a passion for technology, innovation, and exploring the creative depths of the human mind.",
    "Right now, I'm exploring opportunities in solution engineering, networking, and software development, especially with agentic infrastructure. I'm always on the lookout for new opportunities to learn, grow, and make a positive impact in the world. When I'm not coding or studying, you can usually find me at the gym, playing video games, listening to music, or making some other random crazy thing.",
  ],
  quickFacts: [
    { label: "Occupation", value: "BDR @ Monologix" },
    { label: "Based In", value: "Toronto, ON" },
    { label: "Education", value: "BBA & CS @ Wilfrid Laurier University" },
    { label: "Hobbies", value: "Gaming, Traveling, Gym, Photography" },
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
};

export default function IpodAboutView({
  onOpenSocial,
}: {
  onOpenSocial: (platform: IpodSocialPlatform) => void;
}) {
  const [factIndex, setFactIndex] = useState<number | null>(null);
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

  const handleNextFact = () => {
    setFactIndex((prev) =>
      prev === null ? 0 : (prev + 1) % PROFILE.funFacts.length
    );
  };

  return (
    <div className="bg-[#f4f4f5] text-[#18181b] min-h-full pb-3">
      {/* Contacts-style Profile Header */}
      <div className="bg-white border-b border-[#d4d4d8] px-3 py-3 flex items-center gap-3">
        <img
          src={PROFILE.photo}
          alt={PROFILE.name}
          className="w-16 h-16 rounded-[10px] object-cover border border-[#d4d4d8] shadow-[0_1px_3px_rgba(0,0,0,0.12)] shrink-0"
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <h2 className="text-[15px] font-bold text-[#18181b] leading-tight truncate">
            {PROFILE.name}
          </h2>
          <p className="text-[11px] text-[#52525b] leading-snug">
            {PROFILE.subtitle}
          </p>
          <span className="inline-flex items-center gap-1 mt-0.5 rounded-full bg-[#f4f4f5] border border-[#d4d4d8] px-2 py-0.5 text-[9.5px] font-semibold text-[#3f3f46]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#52525b]" aria-hidden="true" />
            {PROFILE.status}
          </span>
        </div>
      </div>

      {/* Bio */}
      <div className={IPOD_SECTION_HEADER}>Bio</div>
      <div className="bg-white border-b border-[#d4d4d8] px-3 py-2.5 space-y-2">
        {PROFILE.bio.map((paragraph, idx) => (
          <p key={idx} className="text-[11.5px] leading-relaxed text-[#27272a]">
            {paragraph}
          </p>
        ))}
      </div>

      {/* Quick Facts List */}
      <div className={IPOD_SECTION_HEADER}>Details</div>
      <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
        {PROFILE.quickFacts.map((fact) => (
          <div
            key={fact.label}
            className="px-3 py-2 flex items-baseline justify-between gap-2.5"
          >
            <span className="text-[10.5px] font-semibold text-[#71717a] shrink-0">
              {fact.label}
            </span>
            <span className="text-[11px] font-medium text-[#18181b] text-right leading-snug">
              {fact.value}
            </span>
          </div>
        ))}
      </div>

      {/* Skills */}
      <div className={IPOD_SECTION_HEADER}>Skills</div>
      <div className="bg-white border-b border-[#d4d4d8] px-3 py-2.5 flex flex-wrap gap-1.5">
        {PROFILE.skills.map((skill) => (
          <span key={skill} className={IPOD_PILL}>
            {skill}
          </span>
        ))}
      </div>

      {/* Fun Fact Card */}
      <div className={IPOD_SECTION_HEADER}>Extras</div>
      <div className="px-3 py-2.5 space-y-2">
        <button
          type="button"
          onClick={handleNextFact}
          className={`${IPOD_BTN} w-full px-3 py-2 flex items-center justify-between text-[11.5px] font-semibold`}
        >
          <span>Random Fun Fact</span>
          <span className="text-[#71717a] font-bold">›</span>
        </button>

        {factIndex !== null && (
          <div className={`${IPOD_CARD} p-2.5 space-y-1.5`}>
            <div className="flex items-center justify-between text-[10px] font-semibold text-[#71717a]">
              <span>
                Fact {factIndex + 1} of {PROFILE.funFacts.length}
              </span>
              <button
                type="button"
                onClick={() => setFactIndex(null)}
                className="text-[#3f3f46] hover:text-[#18181b] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            <p className="text-[11.5px] leading-snug text-[#18181b]">
              {PROFILE.funFacts[factIndex]}
            </p>
          </div>
        )}
      </div>

      {/* Links List Rows */}
      <div className={IPOD_SECTION_HEADER}>Connect</div>
      <div className="bg-white border-b border-[#d4d4d8] divide-y divide-[#e4e4e7]">
        <button
          type="button"
          onClick={() => onOpenSocial("github")}
          className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[#f4f4f5] active:bg-[#e4e4e7] cursor-pointer"
        >
          <span className="text-[12px] font-medium text-[#18181b]">GitHub</span>
          <span className="text-[11px] text-[#71717a] flex items-center gap-1">
            @MichaelTahirovic <span className="text-sm leading-none">›</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSocial("linkedin")}
          className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[#f4f4f5] active:bg-[#e4e4e7] cursor-pointer"
        >
          <span className="text-[12px] font-medium text-[#18181b]">LinkedIn</span>
          <span className="text-[11px] text-[#71717a] flex items-center gap-1">
            in/michaeltahirovic <span className="text-sm leading-none">›</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onOpenSocial("instagram")}
          className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[#f4f4f5] active:bg-[#e4e4e7] cursor-pointer"
        >
          <span className="text-[12px] font-medium text-[#18181b]">Instagram</span>
          <span className="text-[11px] text-[#71717a] flex items-center gap-1">
            @sturdyphotos <span className="text-sm leading-none">›</span>
          </span>
        </button>
        <a
          href="mailto:mtahirovic213@gmail.com"
          className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[#f4f4f5] active:bg-[#e4e4e7]"
        >
          <span className="text-[12px] font-medium text-[#18181b]">Email</span>
          <span className="text-[11px] text-[#71717a] flex items-center gap-1">
            mtahirovic213@gmail.com <span className="text-xs leading-none">↗</span>
          </span>
        </a>
      </div>

      {/* Classic iPod "About" Footer Row */}
      <div className="px-3 pt-2.5 flex items-center justify-between text-[10px] text-[#71717a] tabular-nums">
        <span>Visitor #</span>
        <span className="font-mono font-semibold text-[#3f3f46]">
          {formatVisitorCount(visitorCount)}
        </span>
      </div>
    </div>
  );
}
