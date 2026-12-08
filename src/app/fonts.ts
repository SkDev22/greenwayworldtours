import { Caveat, Instrument_Serif, JetBrains_Mono, Manrope } from "next/font/google";
import localFont from "next/font/local";

/**
 * All fonts are downloaded at build time and served from this site — the
 * browser never contacts Google. See docs/DESIGN-SYSTEM.md for usage.
 */
export const fontSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

export const fontSans = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const fontMono = JetBrains_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const fontHand = Caveat({
  weight: ["500", "600"],
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});

/**
 * Material Symbols Rounded, subset to only the icons the site uses (~9 KB).
 * To add an icon, re-download the subset — see docs/DESIGN-SYSTEM.md.
 */
export const fontIcons = localFont({
  src: "../fonts/material-symbols-rounded.woff2",
  variable: "--font-icons",
  display: "block",
  weight: "400",
});

export const fontVariables = [fontSerif, fontSans, fontMono, fontHand, fontIcons]
  .map((f) => f.variable)
  .join(" ");
