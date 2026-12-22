import type { KeyboardEvent } from "react";
import { motion, type Transition } from "framer-motion";
import type { Node } from "./model";
import { NodeLabels } from "./NodeLabels";
import { NodeShape } from "./NodeShape";
import type { Scene } from "./useTeamMapScene";

/** A large map names only who matters right now; everybody else shows initials until hovered. */
function visibility(scene: Scene, node: Node) {
  const active = node.id === scene.activeId;
  const near = scene.neighbours.has(node.id);
  const { externalOnly } = scene.view;
  return {
    dim: !externalOnly && !active && !near,
    named: !scene.crowded || externalOnly || active || near || node.leaving,
    detailed: !scene.crowded || active || node.leaving,
  };
}

const describe = (node: Node) =>
  [node.label, node.sub, node.leaving ? "leaving" : ""].filter(Boolean).join(", ");

/** Members can be selected; outside contacts are only pictures. */
function interaction(node: Node, selected: boolean, onSelect: (id: string) => void) {
  if (node.outside) return { role: "img" as const, className: "group outline-none " };
  return {
    role: "button" as const,
    tabIndex: 0,
    "aria-pressed": selected,
    className: "group outline-none cursor-pointer",
    onClick: () => onSelect(node.id),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      onSelect(node.id);
    },
  };
}

export function MapNode({
  scene,
  node,
  move,
  pulse,
  onSelect,
}: {
  scene: Scene;
  node: Node;
  move: Transition;
  pulse: boolean;
  onSelect: (id: string) => void;
}) {
  const selected = node.id === scene.focusId;
  const { dim, named, detailed } = visibility(scene, node);
  return (
    <motion.g
      initial={false}
      animate={{ x: node.x, y: node.y }}
      transition={move}
      aria-label={describe(node)}
      {...interaction(node, selected, onSelect)}
      onMouseEnter={() => scene.setHoverId(node.id)}
      onMouseLeave={() => scene.setHoverId(null)}
      onFocus={() => scene.setHoverId(node.id)}
      onBlur={() => scene.setHoverId(null)}
    >
      <g style={{ opacity: dim ? 0.28 : 1, transition: "opacity 200ms" }}>
        <NodeShape node={node} selected={selected} pulse={pulse} />
        <NodeLabels node={node} named={named} detailed={detailed} />
      </g>
    </motion.g>
  );
}
