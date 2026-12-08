import "server-only";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { curveCatmullRom, line } from "d3-shape";
import sriLanka from "./sri-lanka.json";
import type { RouteStop } from "@/content/types";

export interface RouteMapGeometry {
  width: number;
  height: number;
  outline: string;
  grid: string[];
  route: string;
  stops: (RouteStop & { x: number; y: number })[];
}

const W = 400;
const H = 620;
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Projects Sri Lanka and a tour's stops into a 400×620 SVG on the server, so
 * the browser receives plain paths (no d3 or map data in the client bundle).
 */
export function buildRouteMap(stops: RouteStop[]): RouteMapGeometry {
  const feature = sriLanka as unknown as GeoPermissibleObjects;
  const proj = geoMercator().fitExtent(
    [
      [84, 20],
      [W - 48, H - 20],
    ],
    feature,
  );
  const gp = geoPath(proj).digits(1);
  const grid: string[] = [];
  for (let lo = 79.5; lo <= 82; lo += 0.5)
    grid.push(gp({ type: "LineString", coordinates: [[lo, 5.7], [lo, 10]] }) ?? "");
  for (let la = 6; la <= 10; la += 0.5)
    grid.push(gp({ type: "LineString", coordinates: [[79.3, la], [82.2, la]] }) ?? "");

  const pts = stops.map((s) => {
    const [x, y] = proj([s.lon, s.lat]) ?? [0, 0];
    return { ...s, x: r1(x), y: r1(y) };
  });
  const route =
    line<{ x: number; y: number }>()
      .x((p) => p.x)
      .y((p) => p.y)
      .curve(curveCatmullRom.alpha(0.5))(pts) ?? "";

  return { width: W, height: H, outline: gp(feature) ?? "", grid, route, stops: pts };
}
