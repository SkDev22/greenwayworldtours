import Image from "next/image";
import type { CSSProperties } from "react";
import manifest from "@/content/generated/image-manifest.json";
import type { ImageRef } from "@/content/types";

const files = manifest as Record<string, string>;

/** Resolve an image to a URL: CMS upload first, then a local file, else null. */
export function resolveImage(img: Pick<ImageRef, "slot" | "url">): string | null {
  if (img.url) return img.url;
  return files[img.slot] ?? null;
}

/**
 * Photo that fills its (relatively positioned) parent. Until a real image is
 * added (see public/images/README.md) it renders the design's hatched
 * gradient placeholder with a "PHOTO · label" tag.
 */
export function Photo({
  image,
  sizes = "100vw",
  priority = false,
  className = "",
  imgClassName = "",
  tone = "dark",
  showTag = true,
  tagClassName = "left-4 bottom-3.5",
}: {
  image: ImageRef;
  sizes?: string;
  priority?: boolean;
  /** Classes for the fill layer (e.g. hover zoom transforms). */
  className?: string;
  imgClassName?: string;
  /** Hatch colour: dark lines on light gradients, or light lines. */
  tone?: "dark" | "light";
  showTag?: boolean;
  tagClassName?: string;
}) {
  const src = resolveImage(image);
  if (src) {
    return (
      <div className={`absolute inset-0 ${className}`}>
        <Image src={src} alt={image.alt} fill sizes={sizes} priority={priority} className={`object-cover ${imgClassName}`} />
      </div>
    );
  }
  return (
    <>
      <div
        role="img"
        aria-label={image.alt}
        className={`absolute inset-0 ${tone === "light" ? "photo-ph-light" : "photo-ph"} ${className}`}
        style={{ "--c1": image.c1, "--c2": image.c2 } as CSSProperties}
      />
      {showTag && (
        <span
          aria-hidden="true"
          className={`absolute rounded-md bg-paper/85 px-2 py-1.5 font-mono text-[9.5px] font-medium uppercase leading-tight tracking-[.12em] text-forest ${tagClassName}`}
        >
          PHOTO · {image.label}
        </span>
      )}
    </>
  );
}
