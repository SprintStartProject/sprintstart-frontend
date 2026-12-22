import type { TeamMap, TeamMapNode } from "../../../services/teamMapTypes";
import { forceLayout } from "../forceLayout";
import { neighboursOf, type Link, type Node } from "./model";

export const W = 860;
export const H = 560;
const CX = W / 2;
const CY = H / 2;

/** Above this many people rings get too tight and the map switches to a force-directed layout. */
export const RING_LIMIT = 12;

/** Bigger node = more shared knowledge with the rest of the map. */
function radius(id: string, links: readonly Link[], center: boolean): number {
  const weight = links.filter((l) => l.a === id || l.b === id).reduce((sum, l) => sum + l.power, 0);
  return 13 + Math.min(weight, 10) * 1.4 + (center ? 5 : 0);
}

function toNode(n: TeamMapNode, r: number, x: number, y: number): Node {
  return {
    id: n.id,
    label: n.name,
    sub: n.role ?? "",
    outside: n.kind === "contact",
    leaving: n.departure !== null,
    exit: n.departure?.lastDay ?? null,
    daysLeft: n.departure?.daysLeft ?? null,
    r,
    x,
    y,
  };
}

function ring(ids: string[], rx: number, ry: number, offset: number) {
  return ids.map((id, i) => {
    const a = offset + (i / Math.max(ids.length, 1)) * Math.PI * 2;
    return [id, CX + Math.cos(a) * rx, CY + Math.sin(a) * ry] as const;
  });
}

/** Centre first, then those it shares knowledge with on an inner ring, then everybody else further out. */
export function ringLayout(data: TeamMap, center: string, links: readonly Link[]): Node[] {
  const near = neighboursOf(center, links);
  const ids = data.nodes.map((n) => n.id);
  const positions = [
    [center, CX, CY] as const,
    ...ring(
      ids.filter((i) => near.has(i)),
      215,
      140,
      -Math.PI / 2,
    ),
    ...ring(
      ids.filter((i) => i !== center && !near.has(i)),
      350,
      205,
      -Math.PI / 3,
    ),
  ];
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  return positions.flatMap(([id, x, y]) => {
    const n = byId.get(id);
    return n ? [toNode(n, radius(id, links, id === center), x, y)] : [];
  });
}

/** The layout of a large team: positions depend on who shares knowledge, not on who is selected. */
export function crowdedLayout(data: TeamMap, links: readonly Link[]): Node[] {
  const sized = data.nodes.map((n) => ({ id: n.id, r: 9 + radius(n.id, links, false) * 0.25 }));
  const positions = forceLayout(sized, links, { width: W, height: H });
  return data.nodes.map((n, i) => {
    const at = positions.get(n.id) ?? { x: CX, y: CY };
    return toNode(n, sized[i]?.r ?? 12, at.x, at.y);
  });
}

/** Where a line from `from` towards `to` meets the outline of `from` (a circle, or a square for outside contacts). */
export function edgePoint(from: Node, to: Node): { x: number; y: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const reach = from.outside ? from.r / Math.max(Math.abs(ux), Math.abs(uy)) : from.r;
  return { x: from.x + ux * (reach + 1), y: from.y + uy * (reach + 1) };
}
