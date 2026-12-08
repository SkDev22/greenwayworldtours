# Design system (from the Claude Design handoff)

## Colour tokens (`src/app/globals.css` → Tailwind classes)

| Token | Hex | Use |
|---|---|---|
| `forest` | #17352D | Primary text, dark surfaces |
| `night` | #0B1A15 | Deepest backgrounds (hero, CTA, stats) |
| `lime` | #B7DF62 | CTAs, flight paths, highlights |
| `teal` | #1F6F78 | Emphasis on light backgrounds |
| `amber` | #F2A541 | Sunset accents, focus ring |
| `ivory` / `paper` / `sage` | #F7F7F2 / #FDFDF9 / #E9EFD9 | Page, cards, soft panels |
| `muted` | #4A5E55 | Secondary text (AA contrast on ivory) |

## Type

- **Instrument Serif** (`font-serif`): headlines. The italic accent word is `<em className="italic text-lime">` on dark backgrounds and `text-teal` on light ones.
- **Manrope** (`font-sans`): body and UI.
- **JetBrains Mono** (`font-mono`): boarding-pass labels, codes and eyebrows.
- **Caveat** (`font-hand`): postcards and polaroid captions.

## Icons

Material Symbols Rounded, **subset to the icons used** (`src/fonts/material-symbols-rounded.woff2`, about 9 KB).
Use them as `<Icon name="flight" />`. To add an icon, append its name to the list and re-download the subset:

```bash
# names must be alphabetical, comma-separated
curl -A "Mozilla/5.0 Chrome/130" "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=<a,b,c>&display=block"
# then download the woff2 URL in that CSS into src/fonts/material-symbols-rounded.woff2
```

## Motion

The design's `gw-motion.js` was ported to `src/lib/motion` and `src/components/motion`. Every effect cleans itself up when you navigate away.

| Effect | How to use |
|---|---|
| Fade and rise on scroll | `data-reveal` (optional delay in ms), `data-stagger="90"` on a parent |
| Passport stamp press | `data-stamp="delayMs"` |
| Magnetic button | `data-magnetic` (on by default in `<Cta>`) |
| Cursor label | `data-cursor="View"` |
| Transition label on navigation | `data-route="CMB → ALL TOURS"` on links |
| Headline word reveal | `<h1 data-wordin><Words mode="in" parts={…}/></h1>` |
| Scroll-lit words | `<h2 data-words><Words mode="scroll" …/></h2>` |
| Parallax clouds | `<Clouds variant="hero" />` |
| Flight path between sections | mark sections with `data-fp` (home page) |

All effects respect **prefers-reduced-motion**: content shows immediately and the
canvases draw a single still frame. Elements start hidden only when JavaScript is
running, and a fail-safe reveals everything if it isn't.
