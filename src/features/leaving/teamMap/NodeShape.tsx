import { initials, type Node } from "./model";

function toneOf(node: Node): string {
  if (node.leaving) return "fill-app-danger-solid stroke-app-danger-solid";
  return node.outside
    ? "fill-app-surface stroke-app-text-muted"
    : "fill-app-brand stroke-app-brand";
}

function Halo({ node, selected, pulse }: { node: Node; selected: boolean; pulse: boolean }) {
  if (node.leaving) {
    return (
      <>
        {pulse && <circle r={node.r + 2} className="team-map-pulse fill-app-danger-solid" />}
        <circle
          r={node.r + 6}
          className="fill-app-danger-bg stroke-app-danger-border"
          strokeWidth={1}
        />
      </>
    );
  }
  if (!selected) return null;
  return (
    <circle
      r={node.r + 7}
      className="fill-app-brand-soft stroke-app-brand-border"
      strokeWidth={1}
    />
  );
}

/** A member is a circle, an outside contact a dashed square; both carry their initials. */
export function NodeShape({
  node,
  selected,
  pulse,
}: {
  node: Node;
  selected: boolean;
  pulse: boolean;
}) {
  return (
    <>
      <Halo node={node} selected={selected} pulse={pulse} />
      <circle
        r={node.r + 9}
        className="fill-transparent stroke-app-brand opacity-0 group-focus-visible:opacity-100"
        strokeWidth={2}
      />
      {node.outside ? (
        <rect
          x={-node.r}
          y={-node.r}
          width={node.r * 2}
          height={node.r * 2}
          rx={7}
          strokeWidth={2}
          strokeDasharray="4 3"
          className={toneOf(node)}
        />
      ) : (
        <circle r={node.r} strokeWidth={2} className={toneOf(node)} />
      )}
      <text
        textAnchor="middle"
        dominantBaseline="central"
        className={
          (node.outside ? "fill-app-text-muted" : "fill-app-text-inverse") +
          " pointer-events-none text-[11px] font-semibold"
        }
      >
        {initials(node.label)}
      </text>
    </>
  );
}
