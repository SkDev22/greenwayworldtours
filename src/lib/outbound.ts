/**
 * Outbound trips for travellers flying from Sri Lanka (CMB). Keyed by the
 * destination name used in the content (Destination.name, scope "world").
 * Flight times are typical non-stop times from Colombo — indicative only.
 * Used by the home globe and the "Travelling from Sri Lanka" boarding passes.
 */
export interface OutboundInfo {
  /** Main arrival airport (IATA). */
  code: string;
  /** Arrival city shown under the code on the boarding pass. */
  city: string;
  blurb: string;
  flight: string;
  /** Value passed to the trip planner's ?dest= parameter. */
  plan: string;
  /** What we arrange for this trip (shown on the pass). */
  arrange: string;
}

/** Built-in trips abroad (Admin → Content → Trips abroad replaces them). */
export const OUTBOUND: Record<string, OutboundInfo> = {
  Maldives: {
    code: "MLE",
    city: "Malé",
    blurb: "Overwater villas, house reefs and sandbanks — the shortest hop from Colombo to another world.",
    flight: "~1h 20m",
    plan: "Maldives",
    arrange: "Flights · Resort · Transfers",
  },
  India: {
    code: "DEL",
    city: "Delhi",
    blurb: "Rajasthan's forts, Kerala's backwaters and the Taj — we arrange flights, hotels and visas end to end.",
    flight: "~3h 45m to Delhi",
    plan: "India",
    arrange: "Flights · Hotels · Visa",
  },
  Dubai: {
    code: "DXB",
    city: "Dubai",
    blurb: "Desert dunes at dusk, old souks and a skyline like nowhere else — perfect for a short break.",
    flight: "~4h 30m",
    plan: "Dubai",
    arrange: "Flights · Hotels · Visa",
  },
  Thailand: {
    code: "BKK",
    city: "Bangkok",
    blurb: "Islands and longtail boats, temples and street food — from Bangkok to the Andaman coast.",
    flight: "~3h 15m to Bangkok",
    plan: "Thailand",
    arrange: "Flights · Hotels · Tours",
  },
  Singapore: {
    code: "SIN",
    city: "Singapore",
    blurb: "Gardens by the Bay, hawker centres and a city built for easy, family-friendly travel.",
    flight: "~3h 45m",
    plan: "Singapore",
    arrange: "Flights · Hotels · Visa",
  },
};

export const planHref = (dest: string, abroad: Record<string, OutboundInfo>) =>
  `/plan-your-trip?dest=${encodeURIComponent(abroad[dest]?.plan ?? dest)}`;
