// ============================================================================
// EDIT YOUR TRAVEL LOGS & PHOTOS HERE
// Swap placeholder SVG images in /public/media/travelLogs/ with your real photos
// and update the blog descriptions, dates, and captions below anytime.
// ============================================================================

export interface TravelPhoto {
  src: string;
  caption: string;
}

export interface TravelLocation {
  id: string;
  name: string;
  shortName: string;
  region: string;
  country: string;
  /** [longitude, latitude] in decimal degrees */
  coordinates: [number, number];
  coordinatesLabel: string;
  visitedLabel: string;
  category: string;
  elevationOrStat: { label: string; value: string };
  highlights: string[];
  blogTitle: string;
  blog: string[];
  pinColor: string;
  photos: TravelPhoto[];
}

export const TRAVEL_LOCATIONS: readonly TravelLocation[] = [
  {
    id: "nyc",
    name: "New York City",
    shortName: "NYC",
    region: "New York, USA",
    country: "United States",
    coordinates: [-74.006, 40.7128],
    coordinatesLabel: "40.71° N, 74.01° W",
    visitedLabel: "Conference & City Trip",
    category: "Metropolis",
    elevationOrStat: { label: "Boroughs", value: "5" },
    highlights: ["Midtown", "Brooklyn Bridge", "3am Karaoke", "Late-Night Slices"],
    blogTitle: "Concrete Jungle & 3am Karaoke",
    blog: [
      "New York City is pure energy from the second you step out of the station. Everywhere you turn there is something loud, bright, historic, or chaotic happening all at once—and somehow it all clicks together.",
      "Highlight of the trip has to be receiving a standing ovation for my rendition of 'The Theme from New York, New York' during a 3am karaoke session at a conference. I've still never felt more alive. Swap this text with your full NYC travel story whenever you're ready!",
    ],
    pinColor: "#ef4444",
    photos: [
      {
        src: "/media/travelLogs/nyc-1.svg",
        caption: "Manhattan skyline at dusk (drop in your real NYC photo here!)",
      },
      {
        src: "/media/travelLogs/nyc-2.svg",
        caption: "Late-night walk near the Brooklyn Bridge (placeholder)",
      },
    ],
  },
  {
    id: "salt-lake-city",
    name: "Salt Lake City",
    shortName: "Salt Lake",
    region: "Utah, USA",
    country: "United States",
    coordinates: [-111.891, 40.7608],
    coordinatesLabel: "40.76° N, 111.89° W",
    visitedLabel: "Mountain City Visit",
    category: "Mountain Valley",
    elevationOrStat: { label: "Elevation", value: "4,226 ft" },
    highlights: ["Wasatch Mountains", "Downtown Grid", "Scenic Drives", "Golden Hour"],
    blogTitle: "Mountains Right Outside the Window",
    blog: [
      "Coming from flat Southern Ontario, seeing the Wasatch Mountains rise straight up behind the Salt Lake City skyline is unreal. Every street feels like it points straight toward a postcard peak.",
      "Between exploring the crisp downtown grid and taking in those huge western sunsets, SLC easily became one of the most visually striking stops I've ever visited. Add your favourite memories and photos here!",
    ],
    pinColor: "#f59e0b",
    photos: [
      {
        src: "/media/travelLogs/slc-1.svg",
        caption: "Wasatch Range lighting up over Salt Lake City (placeholder)",
      },
      {
        src: "/media/travelLogs/slc-2.svg",
        caption: "Clear skies across the Utah valley (placeholder)",
      },
    ],
  },
  {
    id: "bgsu",
    name: "Bowling Green State University",
    shortName: "BGSU",
    region: "Bowling Green, Ohio, USA",
    country: "United States",
    coordinates: [-83.6317, 41.3776],
    coordinatesLabel: "41.38° N, 83.63° W",
    visitedLabel: "Campus Road Trip",
    category: "University",
    elevationOrStat: { label: "Founded", value: "1910" },
    highlights: ["Campus Quad", "Road Trip", "Orange & Brown", "Midwest Charm"],
    blogTitle: "Down to Bowling Green",
    blog: [
      "Made the trip down into northwest Ohio to visit Bowling Green State University. Classic Midwest college-town energy, brick campus walkways, and plenty of good times with great people.",
      "Always fun seeing how different universities feel compared to home in Waterloo. Swap in your real stories, dates, and favourite campus shots from BGSU here!",
    ],
    pinColor: "#f97316",
    photos: [
      {
        src: "/media/travelLogs/bgsu-1.svg",
        caption: "Classic brick halls across the BGSU campus quad (placeholder)",
      },
      {
        src: "/media/travelLogs/bgsu-2.svg",
        caption: "Bowling Green, Ohio trip memories (placeholder)",
      },
    ],
  },
  {
    id: "ottawa",
    name: "Ottawa",
    shortName: "Ottawa",
    region: "Ontario, Canada",
    country: "Canada",
    coordinates: [-75.6972, 45.4215],
    coordinatesLabel: "45.42° N, 75.70° W",
    visitedLabel: "Capital City Trip",
    category: "National Capital",
    elevationOrStat: { label: "Province", value: "Ontario" },
    highlights: ["Parliament Hill", "Rideau Canal", "ByWard Market", "Peace Tower"],
    blogTitle: "Parliament Views & Canal Walks",
    blog: [
      "There's something awesome about walking up to Parliament Hill and seeing the Peace Tower overlooking the Ottawa River. Ottawa mixes classic Canadian history with super walkable neighborhoods.",
      "From strolling along the Rideau Canal to grabbing food around ByWard Market, it's always worth the drive east. Feel free to drop in your personal photos and favourite Ottawa stories!",
    ],
    pinColor: "#dc2626",
    photos: [
      {
        src: "/media/travelLogs/ottawa-1.svg",
        caption: "Parliament Hill & Peace Tower view (placeholder)",
      },
      {
        src: "/media/travelLogs/ottawa-2.svg",
        caption: "Scenic walk along the Rideau Canal (placeholder)",
      },
    ],
  },
];
