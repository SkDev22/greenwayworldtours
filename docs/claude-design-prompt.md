# Claude Design Prompt — Greenway World Tours Website Redesign

> Copy everything below the line into Claude Design.

---

## Role & Goal

You are a senior product designer and motion designer. Design a complete, high-end, **animation-rich website UI** for **Greenway World Tours**, a Sri Lankan travel company that connects Sri Lanka with the world: inbound tours around Sri Lanka, plus outbound travel, flights, hotels, transport and tailor-made journeys.

This is a full redesign, not a refresh. The current site is a basic single-page template. The new one should feel like a premium, cinematic travel brand: think award-winning travel and airline sites. It should use the **theme of world travel and flight** throughout: airplanes, flight paths, a 3D globe, boarding passes, passport stamps, maps and compasses. Every interaction should feel like part of a journey.

Design high-fidelity, interactive prototypes for **desktop (1440px)** and **mobile (390px)**, with motion clearly specified.

---

## Brand

- **Name:** Greenway World Tours. The logo is a wordmark: "GREENWAY" bold, with "WORLD TOURS" lighter and letter-spaced. Design a refined wordmark plus a small icon mark (for example, a leaf merged with a flight path or globe meridian).
- **Positioning:** "Connecting People, Destinations and Opportunities." It's an emerging travel company built on the established Greenway name, aiming to be a seamless bridge between Sri Lanka and the world.
- **Personality:** adventurous, warm, trustworthy, premium but approachable, rooted in Sri Lankan nature.
- **Tagline options:** "Travel beyond the ordinary." / "Journeys with meaning. Experiences with purpose."

### Color (evolve the existing palette, don't discard it)
- Deep Forest Green `#17352D`: primary, dark sections, text
- Lime Leaf `#B7DF62`: accent, CTAs, flight-path lines, highlights
- Olive `#86A94B`: secondary accent
- Ivory `#F7F7F2`: main light background
- Sage Mist `#E9EFD9`: soft panels
- Add: **Sunset Amber** (around `#F2A541`) for warm highlights and golden-hour moments, and **Ocean Teal** (around `#1F6F78`) for sea, sky and map water.
- Use a night-sky gradient (deep green to near-black) for globe and flight scenes.

### Typography
- Display: an elegant, high-contrast serif with character (for example Fraunces, Playfair Display or a similar editorial serif) for large headlines.
- Body/UI: a clean geometric sans (for example Inter, Manrope or General Sans).
- Utility: a monospace or condensed face for "boarding pass" details such as flight codes, dates, gate numbers and coordinates.
- Use large, confident headline scale, a small uppercase letter-spaced "eyebrow" label above section titles, and generous whitespace.

---

## Signature Animations & Interactions (the heart of this design)

Specify each with trigger, duration, easing and reduced-motion fallback.

1. **Hero: interactive 3D globe and flight.** A slowly rotating, stylised 3D globe (dotted or line-art continents in lime on deep green, with a soft atmospheric glow). Sri Lanka is highlighted with a pulsing marker. Animated arcs fly out from Sri Lanka to world destinations (Maldives, India, Dubai, Thailand, Europe, and others), each with a small airplane gliding along the arc and leaving a fading dotted trail. The globe tilts slightly with mouse movement. Headline text reveals word by word.
2. **Scroll-driven flight path.** A single dashed flight line runs down the whole homepage, drawn progressively as the user scrolls, with a small airplane icon riding the tip and rotating to follow the curve. It passes from section to section, as if the user is flying through the page.
3. **Intro preloader.** A short (no more than 1.5s) loader: an airplane takes off along a curve, the line forms the Greenway wordmark, and the page reveals with a cloud-parting or mask wipe. It runs only on first visit.
4. **Cloud parallax transitions.** Between major sections, layered soft clouds drift at different parallax speeds, as if the camera is flying through them.
5. **Boarding-pass tour cards.** Tour cards are designed as boarding passes, with a perforated tear line, "FROM: CMB → TO: ELLA" style route codes, duration as "FLIGHT TIME" and category as "CLASS". On hover the card lifts, the stub separates slightly and the image zooms.
6. **Passport-stamp reveals.** Highlights and achievements "stamp" onto the page with a slight rotation, an ink-press scale bounce and a texture.
7. **Interactive Sri Lanka map itinerary.** On tour detail pages, an illustrated map of Sri Lanka draws a route between day-stops as the user scrolls the day-by-day itinerary. Each stop's pin drops in, and the active day syncs with the map.
8. **Departure-board counters.** Stats (destinations, travellers, tours, years under the Greenway name) flip like split-flap airport departure boards.
9. **Magnetic and morphing buttons.** CTAs subtly follow the cursor, and the arrow icon turns into a small plane on hover.
10. **Custom cursor (desktop).** A small compass or ring cursor that grows over interactive elements and shows "View", "Drag" or "Fly" labels.
11. **Horizontal-scroll destinations.** A pinned section where destination cards scroll horizontally as the user scrolls vertically, each with depth parallax.
12. **Page transitions.** Navigating between pages plays a quick "window seat" transition: an airplane-window shaped mask expands to reveal the next page.
13. **Micro-interactions.** Form fields underline-draw on focus, a success state shows a plane taking off with a "Your journey is booked for take-off ✈" message, and a floating WhatsApp button gently bobs.

Motion principles: smooth, cinematic and never cheap. Use ease-out curves and 400–900ms reveals with stagger. Everything must respect `prefers-reduced-motion`, with static fallbacks such as a static globe image and instantly drawn lines. Animation must never block reading or the call to action.

---

## Site Map & Screens to Design

### 1. Home
1. **Sticky glass navbar.** Transparent over the hero, then turns into a frosted-glass bar on scroll. Logo, Home, Tours, Destinations, Services, About, Contact, a "Plan Your Trip" lime button, and a language/currency selector (EN, LKR/USD). Mobile: a full-screen menu that opens with a globe or flight animation.
2. **Hero** with the 3D globe and flight arcs (see above). Headline: "Travel beyond the ordinary." Subtext: "Discover unforgettable journeys, beautiful destinations and experiences designed around the way you want to travel." CTAs: "Explore Tours" and "Plan Your Journey". Add a **quick trip search bar** styled like a flight-search widget (Destination · Travel dates · Travellers · Trip style → Search).
3. **Intro / Philosophy.** "Explore the world. Create memories that last forever." Large serif statement with a word-by-word scroll reveal.
4. **Why Greenway (four pillars as passport stamps):**
   - 01 Connecting People: meaningful connections between travellers, local communities and cultures.
   - 02 Discovering Destinations: inspiring destinations in Sri Lanka and around the world.
   - 03 Complete Travel Solutions: flights, accommodation, transportation, tours and experiences.
   - 04 Meaningful Experiences: journeys that become lasting memories.
5. **Featured Tours** (boarding-pass cards; see the tour data below), with filter chips by category and duration.
6. **Destinations.** A horizontal-scroll pinned gallery. Sri Lanka regions: Cultural Triangle, Hill Country, South Coast, East Coast, North (Jaffna), Wildlife Parks. World: Maldives, India, Dubai, Thailand, Singapore.
7. **Services**, as an icon grid with hover flip: Flight Tickets, Hotel Bookings, Tailor-Made Tours, Airport Transfers & Transport, Visa Assistance, Corporate & Group Travel.
8. **Experiences, "Travel Differently".** "It's not just where you go. It's how you experience it." A split layout with video or image collage: safaris, train rides, cultural villages, whale watching, tea country, temples.
9. **Departure-board stats** (split-flap counters).
10. **Testimonials, "Travel Stories".** A postcard-style carousel with a traveller photo, country flag, star rating and handwritten-style quote.
11. **Gallery.** A masonry or polaroid scatter that settles into a grid on scroll.
12. **Final CTA.** "Your next adventure starts here." A large plane flies across the section as it enters view. Button: "Plan My Trip →".
13. **Footer.** A dark green world map in the background with dotted flight routes. Columns: Explore, Company, Services, Contact. Contact: **+94 37 7 100 170**, **marketing@greenwayworldtours.lk**, Sri Lanka (address placeholder). Social: Facebook, Instagram, TikTok, WhatsApp, YouTube. Add a newsletter signup ("Get travel inspiration in your inbox") and the line "© 2026 Greenway World Tours."

### 2. Tours Listing
A hero banner, filters (category, duration, region, budget), a sort control, a boarding-pass card grid, and an empty state ("No flights on this route yet").

### 3. Tour Detail (design it using the "Classic & Cultural Tour")
- A full-bleed image gallery hero with title, duration, category and a "Starting from USD ___" price placeholder.
- Sticky booking sidebar (desktop) or bottom bar (mobile): travel date, travellers, "Enquire Now" and "WhatsApp Us".
- Overview, highlights (as passport stamps), the **interactive Sri Lanka route map with a synced day-by-day timeline**, what's included and excluded (placeholders), accommodation, FAQ accordion, related tours.

### 4. Destinations Listing + Destination Detail
An interactive globe or map entry point, where clicking a region opens its detail. The detail page shows best time to visit, highlights, related tours and a photo story.

### 5. Services
One page with one section per service, each with an illustration and an enquiry CTA.

### 6. About Us
Story, vision and mission; "built on the established Greenway name"; the four pillars; team cards; a timeline styled as a flight route.

### 7. Plan Your Trip (multi-step wizard, an important conversion screen)
A stepper styled as a flight route (Departure → Stop 1 → Stop 2 → Arrival), with the plane advancing as each step completes:
1. Where: destination cards (Sri Lanka, Maldives, India, Other) or a specific tour.
2. When and who: dates or flexible month, adults, children.
3. Style and budget: Culture, Nature & Wildlife, Beach, Spiritual, Romantic, Adventure; budget range slider; hotel class.
4. Your details: full name, email, phone or WhatsApp with country code, country of residence, message.
5. Review: shows the trip summary as a **boarding pass**, then a "Send Enquiry" button that triggers the take-off success animation.

Include validation, error and loading states.

### 8. Contact
Contact cards (phone, email, WhatsApp, address), an embedded map placeholder, a short form and office hours.

### 9. Utility
A 404 page ("Looks like this flight got lost", with an airplane circling a globe and a "Return to Home Base" button) and a cookie notice.

---

## Real Content: Tour Packages

Use this content for the tour cards and detail pages.

1. **Classic & Cultural Tour.** 7 days, Culture & Adventure. *"Experience the beauty, culture, wildlife and beaches of Sri Lanka on an unforgettable journey filled with history, nature, adventure and relaxation."* Highlights: Sigiriya Rock Fortress, Cultural Village Tour, Kandy & Temple of the Tooth, Tea Country & Nuwara Eliya, Ella Train Journey, Nine Arch Bridge, Yala Safari, Mirissa Beach, Galle Fort, Colombo City Tour.
   - Day 1: Airport pick-up / Negombo
   - Day 2: Elephant Foundation / Village Tour / Sigiriya
   - Day 3: Dambulla / Spice Garden / Kandy
   - Day 4: Royal Botanical Garden / Hill Country
   - Day 5: Train Journey / Ella / Nine Arch Bridge
   - Day 6: Yala Safari / South Coast
   - Day 7: Colombo City Tour / Departure
2. **Sri Lanka Scenic Escapes: Hills & South Coast.** 7 days, Romantic Escape. *"A beautiful Sri Lankan escape designed around scenic hill country, cultural experiences, peaceful beaches and unforgettable moments."* Highlights: Kandy, Temple of the Tooth, Royal Botanical Garden, Cultural Show, Nuwara Eliya, Tea Plantations, Waterfalls, South Coast Beaches, Madu River Safari, Galle Fort.
3. **Sri Ramayana Tour.** 8 days, Spiritual & Cultural. *"Follow the legendary Ramayana trail through sacred temples, ancient sites, mountains, waterfalls and culturally important destinations across Sri Lanka."* Highlights: Munneswaram, Koneswaram Kovil, Kanniya Hot Springs, Sigiriya, Dambulla, Seetha Amman Temple, Ravana Waterfall, Ravana Cave, Kelaniya Temple.
4. **Nature Tour.** 14 days, Nature & Wildlife. *"A complete nature and wildlife adventure through mountains, forests, national parks, waterfalls, islands and some of Sri Lanka's most breathtaking landscapes."* Highlights: Pinnawala, PEKOE Trail, Sigiriya, Pigeon Island, Deep Sea Fishing, Ella Railway Trekking, Bambarakanda Waterfall, Udawalawe Safari, Sinharaja Forest, Turtle Conservation.
5. **Sri Lanka Discovered: North to South.** 14 days, Discovery Journey. *"Discover Sri Lanka from the historic northern region through ancient cities, cultural landmarks, hill country landscapes, wildlife and the beautiful South Coast."* Highlights: Jaffna, Nallur Kovil, Anuradhapura, Sigiriya, Kandy, Nuwara Eliya, Ella Train, Yala Safari, Galle Fort, Whale Watching, Colombo.

Prices are not yet available. Use clear placeholders ("From USD —").

---

## Imagery Direction
- Cinematic, golden-hour, authentic Sri Lankan photography: Sigiriya at sunrise, the Nine Arch Bridge with the blue train, tea estates in mist, stilt fishermen, leopards in Yala, whales off Mirissa, Galle Fort, Jaffna temples.
- Use clearly marked **placeholder** images. Final photography will be owned or licensed.
- Combine photography with line-art illustration: flight paths, map contours, compass roses, topographic lines and stamp textures in lime or ivory.
- Subtle film grain and paper texture on light sections, for a travel-journal feel.

---

## Components to Define (design system page)
Buttons (primary lime, secondary outline, ghost, icon, magnetic) · Navbar states · Boarding-pass tour card · Destination card · Service card · Passport stamp badge · Split-flap counter · Testimonial postcard · Form inputs (text, phone with country code, date, select, slider, chips) · Stepper (flight route) · Modal/drawer · Accordion · Tabs · Filter chips · Tooltip · Toast · Map pin · Breadcrumb · Pagination · Floating WhatsApp button · Loader.

Define tokens for color, type scale, spacing (8pt grid), radius, shadows, glassmorphism, and **motion tokens** (durations, easings, stagger).

---

## Requirements & Constraints
- **Responsive:** desktop 1440, laptop 1280, tablet 768 and mobile 390. Mobile isn't an afterthought: most visitors will be on phones. Simplify heavy 3D on mobile (lighter globe, fewer arcs).
- **Performance-aware:** the motion should be achievable with Three.js or React Three Fiber (globe), GSAP with ScrollTrigger (scroll paths, pinning), Framer Motion (UI and page transitions) and Lottie (small icons). Avoid designs that need autoplaying full-screen video to work.
- **Accessibility:** WCAG 2.1 AA contrast, visible focus states, keyboard-navigable modals and menus, and reduced-motion variants of every signature animation.
- **Conversion first:** the "Plan Your Trip" CTA and WhatsApp contact must be reachable within one tap from anywhere.
- **SEO-friendly layouts:** real text headings, not text baked into images. Each tour and destination gets its own page.

---

## Deliverables
1. A design system and style guide page (tokens, typography, color, components, motion specs).
2. High-fidelity desktop and mobile screens for all pages listed above.
3. Interactive prototype of the main flow: Home → Tour listing → Tour detail → Plan Your Trip wizard → Success.
4. Motion specification for each signature animation (trigger, timing, easing, reduced-motion fallback).
5. Brief annotations explaining key design decisions.

Make it bold, memorable and unmistakably about **flying from Sri Lanka to the world**, while keeping it clean, fast to scan and easy to book.
