/**
 * Scans /public/images and writes a manifest mapping each image "slot" (path
 * without extension) to the real file. Components show a styled placeholder
 * for any slot that has no file yet — so adding a photo is just dropping a
 * correctly-named file into /public/images (see public/images/README.md).
 *
 * Runs automatically before `pnpm dev` and `pnpm build`.
 */
import { readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, relative, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const imagesDir = join(root, "public", "images");
const outFile = join(root, "src", "content", "generated", "image-manifest.json");

const ALLOWED = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
// Lower index wins if two files share a slot (e.g. 1.jpg and 1.webp).
const PRIORITY = [".avif", ".webp", ".jpg", ".jpeg", ".png"];

const manifest = {};
const walk = (dir) => {
  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    const ext = extname(name).toLowerCase();
    if (!ALLOWED.has(ext)) continue;
    const rel = relative(imagesDir, full).split(sep).join("/");
    const slot = rel.slice(0, -ext.length);
    // Slots are lowercase, URL-safe paths only.
    if (!/^[a-z0-9/_-]+$/.test(slot)) {
      console.warn(`[images] skipped "${rel}": use lowercase letters, numbers, - and _ only`);
      continue;
    }
    const prev = manifest[slot];
    if (!prev || PRIORITY.indexOf(ext) < PRIORITY.indexOf(extname(prev))) {
      manifest[slot] = `/images/${rel}`;
    }
  }
};
walk(imagesDir);

mkdirSync(dirname(outFile), { recursive: true });
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(outFile, JSON.stringify(sorted, null, 2) + "\n");
console.log(`[images] ${Object.keys(sorted).length} image(s) found in public/images`);

// ------------------------------------------------------------------ videos
// public/videos/<slot>.mp4 (required) and optional <slot>.webm (smaller, used
// first by browsers that support it). See public/videos/README.md.
const videosDir = join(root, "public", "videos");
const videoOut = join(root, "src", "content", "generated", "video-manifest.json");
const videos = {};
const walkVideos = (dir) => {
  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walkVideos(full);
      continue;
    }
    const ext = extname(name).toLowerCase();
    if (ext !== ".mp4" && ext !== ".webm") continue;
    const rel = relative(videosDir, full).split(sep).join("/");
    const slot = rel.slice(0, -ext.length);
    if (!/^[a-z0-9/_-]+$/.test(slot)) {
      console.warn(`[videos] skipped "${rel}": use lowercase letters, numbers, - and _ only`);
      continue;
    }
    const size = statSync(full).size;
    if (size > 15 * 1024 * 1024) console.warn(`[videos] "${rel}" is ${(size / 1048576).toFixed(1)} MB — aim for under 6 MB (see README).`);
    videos[slot] ??= {};
    videos[slot][ext.slice(1)] = `/videos/${rel}`;
  }
};
walkVideos(videosDir);
// A slot needs an MP4 (plays everywhere); WebM alone is ignored.
const playable = Object.fromEntries(
  Object.entries(videos)
    .filter(([slot, v]) => {
      if (!v.mp4) console.warn(`[videos] "${slot}" has no .mp4 — add one (WebM alone doesn't play on iPhone).`);
      return Boolean(v.mp4);
    })
    .sort(([a], [b]) => a.localeCompare(b)),
);
writeFileSync(videoOut, JSON.stringify(playable, null, 2) + "\n");
console.log(`[videos] ${Object.keys(playable).length} video(s) found in public/videos`);
