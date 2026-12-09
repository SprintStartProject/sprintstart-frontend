import { useMemo, useState } from "react";
import { SegmentedTabs } from "../../components/ui/SegmentedTabs";
import { PmCard } from "../pm-area/components/PmCard";
import { Badge } from "../../components/ui/Badge";
import { CONTACTS, EDGES, MEMBERS, memberById, STEPS } from "./data";
import { useLeaving } from "./store";

type Filter = "all" | "outside";
const W = 760;
const H = 520;
const CX = W / 2;
const CY = H / 2;

interface Node {
  id: string;
  label: string;
  sub: string;
  outside: boolean;
  x: number;
  y: number;
}

const label = (id: string) => memberById(id)?.name ?? CONTACTS.find((c) => c.id === id)?.name ?? id;

function layout(center: string, gone: ReadonlySet<string>): Node[] {
  const ids = [...MEMBERS.map((m) => m.id).filter((id) => !gone.has(id)), ...CONTACTS.map((c) => c.id)];
  const near = new Set(EDGES.flatMap(([a, b]) => (a === center ? [b] : b === center ? [a] : [])));
  const ring1 = ids.filter((i) => near.has(i));
  const ring2 = ids.filter((i) => i !== center && !near.has(i));
  const place = (list: string[], r: number, offset: number) =>
    list.map((id, i) => {
      const a = offset + (i / Math.max(list.length, 1)) * Math.PI * 2;
      return [id, CX + Math.cos(a) * r * 1.25, CY + Math.sin(a) * r] as const;
    });
  const pos = [[center, CX, CY] as const, ...place(ring1, 150, -Math.PI / 2), ...place(ring2, 235, -Math.PI / 3)];
  return pos.map(([id, x, y]) => {
    const c = CONTACTS.find((k) => k.id === id);
    return { id, label: label(id), sub: c ? `${c.topic}` : (memberById(id)?.role ?? ""), outside: Boolean(c), x, y };
  });
}

/** Relationship map of the team and its outside contacts, centred on the selected person. */
export function TeamMap({ focusId, onFocus }: { focusId: string; onFocus: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const left = useLeaving();
  const nodes = useMemo(
    () => layout(focusId, new Set(left.filter((l) => l.step === STEPS.length - 1).map((l) => l.id))),
    [focusId, left],
  );
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const shown = (n: Node) =>
    filter === "all" || n.id === focusId || n.outside;

  return (
    <PmCard>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          value={filter}
          onChange={setFilter}
          layoutId="team-map-filter"
          ariaLabel="Team map filter"
          options={[
            { value: "all", label: "All" },
            { value: "outside", label: "Outside" },
          ]}
        />
        <div className="flex items-center gap-3 text-xs text-app-text-muted">
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-app-brand" />Team</span>
          <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full border-2 border-app-text-muted" />Outside</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Relationship map">
        {EDGES.map(([a, b]) => {
          const p = byId.get(a);
          const q = byId.get(b);
          if (!p || !q || !shown(p) || !shown(q)) return null;
          const hot = a === focusId || b === focusId;
          return (
            <line key={a + b} x1={p.x} y1={p.y} x2={q.x} y2={q.y}
              className={hot ? "stroke-app-brand" : "stroke-app-border"} strokeWidth={hot ? 2 : 1.25} />
          );
        })}
        {nodes.filter(shown).map((n) => {
          const fill = n.outside ? "fill-app-surface stroke-app-text-muted" : "fill-app-brand stroke-app-brand";
          return (
            <g key={n.id} onClick={() => !n.outside && onFocus(n.id)} className={n.outside ? "" : "cursor-pointer"}>
              <circle cx={n.x} cy={n.y} r={n.id === focusId ? 22 : 15} strokeWidth={2} className={fill} />
              <text x={n.x} y={n.y + (n.id === focusId ? 40 : 32)} textAnchor="middle" className="fill-app-text text-[12px] font-medium">{n.label}</text>
              <text x={n.x} y={n.y + (n.id === focusId ? 54 : 45)} textAnchor="middle" className="fill-app-text-muted text-[10px]">{n.sub}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex items-center gap-2 text-xs text-app-text-muted">
        <Badge variant="neutral" size="sm">Centred on {label(focusId)}</Badge>
        Click a person to centre the map on them.
      </div>
    </PmCard>
  );
}
