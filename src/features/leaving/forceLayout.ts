import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";

export interface LayoutNode {
  id: string;
  r: number;
}

export interface LayoutLink {
  a: string;
  b: string;
  /** 1 (light) to 3 (heavy). */
  power: number;
}

export interface Box {
  width: number;
  height: number;
}

interface Body extends SimulationNodeDatum {
  id: string;
  r: number;
}

/** Room around a node for its initials' neighbours and a name underneath. */
const GAP = 14;
/** The corner the legend covers, in the map's own units. */
const LEGEND = { width: 190, height: 125 };
const TICKS = 300;

/** Keeps a node on the map, clear of the hint at the top and the legend in the bottom-left corner. */
function confine(body: Body, { width, height }: Box): void {
  const side = body.r + 24;
  const x = Math.min(Math.max(body.x ?? width / 2, side), width - side);
  let y = Math.min(Math.max(body.y ?? height / 2, body.r + 34), height - body.r - 36);
  if (x - body.r < LEGEND.width && y + body.r > height - LEGEND.height)
    y = height - LEGEND.height - body.r;
  body.x = x;
  body.y = y;
}

/**
 * Positions for a team too large for rings: people who share knowledge are pulled together, nobody overlaps.
 * The same input always gives the same picture, so the map does not reshuffle when somebody is selected.
 */
export function forceLayout(
  nodes: readonly LayoutNode[],
  links: readonly LayoutLink[],
  box: Box,
): Map<string, { x: number; y: number }> {
  const bodies: Body[] = nodes.map((n) => ({ id: n.id, r: n.r }));
  const simulation = forceSimulation(bodies)
    .force(
      "link",
      forceLink<Body, { source: string; target: string; power: number }>(
        links.map((l) => ({ source: l.a, target: l.b, power: l.power })),
      )
        .id((n) => n.id)
        .distance((l) => 170 - l.power * 30)
        .strength((l) => 0.04 * l.power),
    )
    .force("charge", forceManyBody().strength(-9000 / Math.max(nodes.length, 12)))
    .force("x", forceX(box.width / 2).strength(0.04))
    .force("y", forceY(box.height / 2).strength(0.08))
    .force("collide", forceCollide<Body>((n) => n.r + GAP).iterations(3))
    .stop();

  // Confined after every tick, so nodes pushed against a border spread along it.
  for (let i = 0; i < TICKS; i++) {
    simulation.tick();
    bodies.forEach((b) => confine(b, box));
  }

  return new Map(bodies.map((b) => [b.id, { x: b.x ?? 0, y: b.y ?? 0 }]));
}
