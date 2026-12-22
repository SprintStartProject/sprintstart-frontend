import { short, type Node } from "./model";

function subtitle(node: Node): string {
  if (!node.leaving || node.daysLeft === null) return short(node.sub);
  return node.daysLeft >= 0 ? `Leaving in ${node.daysLeft} days` : "Left";
}

/** Name and, below it, role or days left. */
export function NodeLabels({
  node,
  named,
  detailed,
}: {
  node: Node;
  named: boolean;
  detailed: boolean;
}) {
  return (
    <>
      {named && (
        <text
          y={node.r + (node.leaving ? 20 : 16)}
          textAnchor="middle"
          style={{ paintOrder: "stroke" }}
          strokeWidth={4}
          strokeLinejoin="round"
          className="pointer-events-none fill-app-text stroke-app-surface text-[12px] font-semibold"
        >
          {node.label}
        </text>
      )}
      {detailed && (
        <text
          y={node.r + (node.leaving ? 34 : 30)}
          textAnchor="middle"
          style={{ paintOrder: "stroke" }}
          strokeWidth={4}
          strokeLinejoin="round"
          className={
            "pointer-events-none stroke-app-surface text-[10px] " +
            (node.leaving ? "fill-app-danger-text font-semibold" : "fill-app-text-muted")
          }
        >
          {subtitle(node)}
        </text>
      )}
    </>
  );
}
