/**
 * Internationalisation config. English only for now.
 *
 * To add a language later (e.g. Sinhala "si", Tamil "ta"):
 *  1. Add it to `locales` below.
 *  2. Move pages under `src/app/[locale]/` and read `params.locale`.
 *  3. Add a dictionary in `src/i18n/messages/<locale>.ts` mirroring `en.ts`.
 *  4. Store translated content per locale in the database (e.g. a locale column or per-locale keys).
 * Shared UI strings already live in `messages/en.ts`, so step 3 is a copy.
 */
export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeMeta: Record<Locale, { label: string; htmlLang: string; ogLocale: string }> = {
  en: { label: "English", htmlLang: "en", ogLocale: "en_GB" },
};
