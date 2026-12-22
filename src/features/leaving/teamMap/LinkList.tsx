import type { Node } from "./model";

export interface ListedLink {
  node: Node;
  power: number;
  files: number;
}

function Meter({ power, leaving }: { power: number; leaving: boolean }) {
  const filled = leaving ? "bg-app-danger-solid" : "bg-app-brand";
  return (
    <span className="flex shrink-0 gap-0.5" aria-label={`Overlap ${Math.round(power)} of 3`}>
      {[1, 2, 3].map((i) => (
        <i
          key={i}
          className={
            "h-1.5 w-3 rounded-full " + (i <= Math.round(power) ? filled : "bg-app-border")
          }
        />
      ))}
    </span>
  );
}

/** The selected person's links, each with how much the two share. */
export function LinkList({
  links,
  leaving,
  onSelect,
  onHover,
}: {
  links: ListedLink[];
  leaving: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  if (links.length === 0) return <p className="text-sm text-app-text-muted">Nobody yet.</p>;
  return (
    <ul className="space-y-1">
      {links.map(({ node, power, files }) => (
        <li key={node.id}>
          <button
            type="button"
            disabled={node.outside}
            onClick={() => onSelect(node.id)}
            onMouseEnter={() => onHover(node.id)}
            onMouseLeave={() => onHover(null)}
            title={`${files} shared files`}
            className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-sm text-app-text enabled:hover:bg-app-surface-muted"
          >
            <span className="truncate">{node.label}</span>
            <Meter power={power} leaving={leaving} />
          </button>
        </li>
      ))}
    </ul>
  );
}
