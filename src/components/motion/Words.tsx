import { Fragment, type ReactNode } from "react";

/**
 * Splits headline text into individually animatable word spans, in React
 * (no DOM mutation after hydration). A part with `em` is rendered italic in
 * the accent colour, matching the design's <em> styling.
 *
 *   mode="in"     → word-by-word rise on load (hero headlines), see WordsIn
 *   mode="scroll" → words light up as you scroll, see ScrollWords
 */
export interface WordPart {
  text: string;
  em?: boolean;
}

export function Words({
  parts,
  mode,
  emClassName = "italic text-lime",
}: {
  parts: WordPart[];
  mode: "in" | "scroll";
  emClassName?: string;
}): ReactNode {
  let index = 0;
  return parts.map((part, pi) => {
    const words = part.text.split(/(\s+)/).filter(Boolean);
    const content = words.map((w, wi) => {
      if (/^\s+$/.test(w)) return <Fragment key={wi}> </Fragment>;
      const i = index++;
      return mode === "in" ? (
        <span key={wi} className="-mb-[.08em] inline-block overflow-hidden pb-[.08em] align-bottom">
          <span data-w={i} className="gw-word inline-block">
            {w}
          </span>
        </span>
      ) : (
        <span key={wi} data-w={i} className="transition-none">
          {w}
        </span>
      );
    });
    return part.em ? (
      <em key={pi} className={emClassName}>
        {content}
      </em>
    ) : (
      <Fragment key={pi}>{content}</Fragment>
    );
  });
}
