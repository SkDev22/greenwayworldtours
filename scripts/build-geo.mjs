/**
 * Builds the small geo datasets the site needs, so the browser never has to
 * download d3 or the full world atlas at runtime.
 *
 *  - src/lib/geo/land-mask.json : a 0.5° land/sea bitmask (base64) used by the
 *    hero globe and the footer world map.
 *  - src/lib/geo/sri-lanka.json : the Sri Lanka outline (GeoJSON) used by the
 *    server to draw itinerary route maps.
 *
 * Run with: pnpm geo   (only needed if you change resolution or sources)
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "src", "lib", "geo");
mkdirSync(outDir, { recursive: true });

const readAtlas = (name) =>
  JSON.parse(readFileSync(require.resolve(`world-atlas/${name}`), "utf8"));

// ---------------------------------------------------------------- land mask
const RES = 0.5; // degrees per cell
const W = 360 / RES; // 720 columns, lon -180..180
const H = 180 / RES; // 360 rows, lat 90..-90
const bits = new Uint8Array(Math.ceil((W * H) / 8));

const landTopo = readAtlas("land-110m.json");
const land = feature(landTopo, landTopo.objects.land);
const polygons =
  land.type === "FeatureCollection"
    ? land.features.flatMap((f) => toPolys(f.geometry))
    : toPolys(land.geometry);

function toPolys(g) {
  if (g.type === "Polygon") return [g.coordinates];
  if (g.type === "MultiPolygon") return g.coordinates;
  return [];
}

// Even-odd scanline fill per row, in plain lon/lat space. Natural Earth splits
// polygons at the antimeridian, and we only care about lat > -60 (Antarctica
// is excluded from the globe), so planar filling is accurate enough here.
for (let row = 0; row < H; row++) {
  const lat = 90 - (row + 0.5) * RES;
  if (lat < -60) continue;
  const xs = [];
  for (const poly of polygons) {
    for (const ring of poly) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[j];
        if (y1 > lat !== y2 > lat) {
          xs.push(x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
    }
  }
  xs.sort((a, b) => a - b);
  for (let k = 0; k + 1 < xs.length; k += 2) {
    const c0 = Math.max(0, Math.ceil((xs[k] + 180) / RES - 0.5));
    const c1 = Math.min(W - 1, Math.floor((xs[k + 1] + 180) / RES - 0.5));
    for (let c = c0; c <= c1; c++) {
      const idx = row * W + c;
      bits[idx >> 3] |= 1 << (idx & 7);
    }
  }
}

writeFileSync(
  join(outDir, "land-mask.json"),
  JSON.stringify({ res: RES, width: W, height: H, data: Buffer.from(bits).toString("base64") }),
);

// ---------------------------------------------------------------- Sri Lanka
const countries = readAtlas("countries-50m.json");
const lk = feature(countries, countries.objects.countries).features.find(
  (f) => Number(f.id) === 144,
);
if (!lk) throw new Error("Sri Lanka (ISO 144) not found in world-atlas");
const round = (v) => Math.round(v * 1e4) / 1e4;
const roundCoords = (c) => (typeof c[0] === "number" ? c.map(round) : c.map(roundCoords));
writeFileSync(
  join(outDir, "sri-lanka.json"),
  JSON.stringify({ type: "Feature", properties: { name: "Sri Lanka" }, geometry: { type: lk.geometry.type, coordinates: roundCoords(lk.geometry.coordinates) } }),
);

let landCells = 0;
for (const b of bits) for (let i = 0; i < 8; i++) landCells += (b >> i) & 1;
console.log(`land-mask: ${W}x${H} cells, ${landCells} land`);
console.log(`sri-lanka: ${lk.geometry.type}`);
