import { useReducedMotion } from "framer-motion";
import { H, W } from "./layout";
import { MapEdges } from "./MapEdges";
import { MapLegend } from "./MapLegend";
import { MapNode } from "./MapNode";
import type { Scene } from "./useTeamMapScene";

const PULSE_STYLE = `
  .team-map-pulse {
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
    animation: team-map-pulse 2.2s ease-out infinite;
  }
  @keyframes team-map-pulse {
    from { opacity: 0.35; transform: scale(1); }
    to { opacity: 0; transform: scale(1.7); }
  }
`;

export function MapCanvas({ scene, onSelect }: { scene: Scene; onSelect: (id: string) => void }) {
  const reduceMotion = useReducedMotion();
  const move = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 120, damping: 20 };
  return (
    <div className="relative">
      <p className="pointer-events-none absolute top-3 left-3 z-10 text-xs text-app-text-subtle">
        {scene.crowded
          ? "Click a team member to highlight their links."
          : "Click a team member to centre the map on them."}
      </p>
      <MapLegend withContacts={scene.view.hasContacts} />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-xl bg-app-surface-muted/40"
        role="group"
        aria-label="Relationship map"
      >
        <style>{PULSE_STYLE}</style>
        <MapEdges scene={scene} move={move} />
        {scene.nodes
          .filter((n) => scene.view.shows(n.id))
          .map((n) => (
            <MapNode
              key={n.id}
              scene={scene}
              node={n}
              move={move}
              pulse={!reduceMotion}
              onSelect={onSelect}
            />
          ))}
      </svg>
    </div>
  );
}
