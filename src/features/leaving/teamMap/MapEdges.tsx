import { motion, type Transition } from "framer-motion";
import { edgePoint } from "./layout";
import type { Link, Node } from "./model";
import type { Scene } from "./useTeamMapScene";

/** Which links are drawn at all: a large map keeps to the backbone and the active person's links. */
function isDrawn(scene: Scene, link: Link, hot: boolean): boolean {
  if (!scene.view.shows(link.a) || !scene.view.shows(link.b)) return false;
  if (scene.view.externalOnly) return scene.view.isExternalLink(link);
  return !scene.crowded || hot || scene.strongest.has(link);
}

function restingOpacity(scene: Scene): number {
  if (scene.view.externalOnly) return 0.8;
  return scene.crowded ? 0.25 : 0.45;
}

function toneOf(hot: boolean, leaving: boolean): string {
  if (!hot) return "stroke-app-border-strong";
  return leaving ? "stroke-app-danger-solid" : "stroke-app-brand";
}

function Edge({
  from,
  to,
  power,
  hot,
  opacity,
  tone,
  move,
}: {
  from: Node;
  to: Node;
  power: number;
  hot: boolean;
  opacity: number;
  tone: string;
  move: Transition;
}) {
  const start = edgePoint(from, to);
  const end = edgePoint(to, from);
  return (
    <motion.line
      initial={false}
      animate={{ x1: start.x, y1: start.y, x2: end.x, y2: end.y, opacity }}
      transition={move}
      className={tone}
      strokeWidth={0.3 + power * (hot ? 0.5 : 0.35)}
      strokeLinecap="round"
    />
  );
}

export function MapEdges({ scene, move }: { scene: Scene; move: Transition }) {
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));
  const activeLeaving = byId.get(scene.activeId)?.leaving ?? false;
  return scene.links.map((link) => {
    const from = byId.get(link.a);
    const to = byId.get(link.b);
    const hot = link.a === scene.activeId || link.b === scene.activeId;
    if (!from || !to || !isDrawn(scene, link, hot)) return null;
    return (
      <Edge
        key={link.a + link.b}
        from={from}
        to={to}
        power={link.power}
        hot={hot}
        opacity={hot ? 1 : restingOpacity(scene)}
        tone={toneOf(hot, activeLeaving)}
        move={move}
      />
    );
  });
}
