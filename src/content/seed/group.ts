/*
 * Greenway Group (/group) and group heritage on /about.
 *
 * Source: the Greenway Visa Center website (github.com/SkDev22/greenway_web, lib/group.ts),
 * whose content was checked against the companies' own sites on 25–26 Nov 2026:
 *   greenway.lk (About, Services, Chairman's message) · greenwaylands.com · public listings.
 * Only facts a source states are used. Greenway World Tours' own entry comes from this site.
 *
 * Logos are image slots: public/images/group/logos/<slug>.png (see public/images/README.md).
 * Until a logo is added, the company's initials are shown.
 */

export interface GroupCompany {
  slug: string;
  name: string;
  /** What it is, in a few words. */
  kind: string;
  /** "Since 1986", "Est. 2024"… Left out when the year isn't confirmed. */
  since?: string;
  summary: string;
  highlights: string[];
  link?: { href: string; label: string; external: boolean };
  /** This website's own company. */
  current?: boolean;
  /** Placeholder tint while there's no logo. */
  tint: string;
}

export const GROUP_FOUNDED = 1986;
/** Years since Greenway Agencies opened (40 in 2026). */
export const heritageYears = (founded: number, now = new Date()) => now.getFullYear() - founded;

export const groupCompanies: GroupCompany[] = [
  {
    slug: "agencies",
    name: "Greenway Agencies",
    kind: "Foreign employment",
    since: "Since 1986",
    summary:
      "Where the group began. A foreign employment agency licensed by the Sri Lanka Bureau of Foreign Employment, connecting Sri Lankan workers with jobs abroad in homes, construction, hotels and security.",
    highlights: [
      "SLBFE licence No. 788",
      "Jobs in Japan, South Korea, Israel, Cyprus, Singapore and the Gulf",
      "Workers trained at Greenway Grand Home and the Language Training School",
    ],
    link: { href: "https://greenway.lk/", label: "greenway.lk", external: true },
    tint: "#1F6F78",
  },
  {
    slug: "lands",
    name: "Greenway Lands",
    kind: "Land & homes",
    since: "Since 2007",
    summary:
      "Land blocks, gated communities and villas across the Kurunegala district, with surveying, legal work and valuation handled by its own team. Every block sold gets trees planted, part of its “green city” idea.",
    highlights: ["Land and housing projects around Kurunegala", "In-house surveyors and legal officers", "“The best investment on Earth is earth”"],
    link: { href: "https://greenwaylands.com/", label: "greenwaylands.com", external: true },
    tint: "#5E7A55",
  },
  {
    slug: "unique",
    name: "Unique International College",
    kind: "English-medium school",
    summary: "A private, English-medium school in Kurunegala, giving local children an international-style education close to home.",
    highlights: ["English-medium education", "Kurunegala"],
    link: { href: "https://www.facebook.com/uickurunegala", label: "Facebook page", external: true },
    tint: "#8A6A43",
  },
  {
    slug: "technical",
    name: "Greenway Technical College",
    kind: "Technical training",
    since: "Est. 2024",
    summary: "Hands-on courses in the trades employers abroad ask for, so people with no experience can build real skills before they travel.",
    highlights: ["Electrical, plumbing, welding, masonry and tiling", "Shuttering carpentry, refrigeration and air conditioning", "Short courses and NVQ courses"],
    link: { href: "https://www.facebook.com/profile.php?id=61556302949686", label: "Facebook page", external: true },
    tint: "#B4532A",
  },
  {
    slug: "language-school",
    name: "Greenway Language Training School",
    kind: "Language & English test classes",
    summary:
      "Language classes for people preparing to work or study abroad, from Japanese for jobs in Japan to the English tests universities and visas ask for.",
    highlights: ["Japanese: JLPT N5 and N4", "Arabic and Hebrew", "IELTS and PTE preparation"],
    link: { href: "https://greenway.lk/capabilites-expertise/", label: "greenway.lk", external: true },
    tint: "#4F8F8F",
  },
  {
    slug: "grandhome",
    name: "Greenway Grand Home",
    kind: "Caregiver & housekeeping training",
    summary: "A multi-storey residential training centre with more than 500 trainees, preparing people for caregiving and housekeeping jobs abroad.",
    highlights: [
      "Caregiver training, with a course accepted in Israel, Japan and other countries",
      "Housekeeping (HK) training",
      "On-site restaurant run by skilled chefs",
    ],
    link: { href: "https://greenway.lk/capabilites-expertise/", label: "greenway.lk", external: true },
    tint: "#A7894F",
  },
  {
    slug: "manasa",
    name: "Manasa Magazine",
    kind: "Magazine",
    summary: "Manasa Sangarawa, the magazine of Greenway Group.",
    highlights: [],
    tint: "#7A3B2A",
  },
  {
    slug: "visa",
    name: "Greenway Visa Center",
    kind: "Visa guidance",
    summary:
      "Honest guidance on student, tourist and visitor visas and IELTS preparation, from the first chat to the day you fly.",
    highlights: ["Student visas for 7 study destinations", "Tourist visas for 11 countries", "Free consultations, in office or online"],
    tint: "#2E5A45",
  },
  {
    slug: "world-tours",
    name: "Greenway World Tours",
    kind: "Travel & tours",
    summary:
      "Private, chauffeur-guided journeys around Sri Lanka for visitors, and flights, hotels, transfers and visa support for Sri Lankans travelling abroad.",
    highlights: ["Five signature island tours", "Trips abroad from Colombo", "Tailor-made itineraries, reply within 24 hours"],
    link: { href: "/tours", label: "Our tours", external: false },
    current: true,
    tint: "#17352D",
  },
];

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** 9 → "nine" (for "One of nine Greenway companies"). */
export const countWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

/** Initials for the placeholder logo tile, e.g. "Greenway Lands" → "GL". */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

export interface GroupMilestone {
  when: string;
  title: string;
  text: string;
}

/** Only dates a source confirms. Add more as they're provided. */
export const groupMilestones: GroupMilestone[] = [
  {
    when: "1986",
    title: "Greenway Agencies opens in Kurunegala",
    text: "Under the leadership of Dr. Santha Jayasundara, Greenway starts helping Sri Lankan workers find jobs abroad.",
  },
  {
    when: "2007",
    title: "Greenway Lands is founded",
    text: "The group moves into land and housing, building gated communities and residencies around Kurunegala.",
  },
  {
    when: "2024",
    title: "Greenway Technical College opens",
    text: "Trade courses and NVQ training give people the practical skills overseas employers look for.",
  },
  {
    when: "2025",
    title: "Honoured for 40 years of service",
    text: "The Sri Lanka Bureau of Foreign Employment honours Greenway Agencies at the President’s House for four decades of service.",
  },
  {
    when: "Today",
    title: "Visas and travel join the group",
    text: "Greenway Visa Center and Greenway World Tours bring the group’s experience abroad to students, travellers and families.",
  },
];

export const chairman = {
  name: "Dr. Santha Jayasundara",
  role: "Chairman, Greenway Group",
  // From the Chairman's message on greenway.lk
  quote: "This is more than a service. This is about building bridges, uplifting communities, and supporting a vision of hope and resilience.",
};

/** Everything on /group (and the group parts of /about), as edited in Admin → Content → Our Group. */
export interface GroupContent {
  founded: number;
  chairman: { name: string; role: string; quote: string };
  companies: GroupCompany[];
  milestones: GroupMilestone[];
}

export const seedGroup: GroupContent = { founded: GROUP_FOUNDED, chairman, companies: groupCompanies, milestones: groupMilestones };
