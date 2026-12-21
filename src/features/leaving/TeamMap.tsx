import { useMemo, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SegmentedTabs } from "../../components/ui/SegmentedTabs";
import { PmCard } from "../pm-area/components/PmCard";
import { Badge } from "../../components/ui/Badge";
import {
  CONTACTS,
  daysUntil,
  EDGES,
  EDGE_STRENGTH,
  formatDate,
  MEMBERS,
  memberById,
  STEPS,
} from "./data";
import { useLeaving } from "./store";

type Filter = "all" | "outside";
const W = 860;
const H = 560;
const CX = W / 2;
const CY = H / 2;

interface Node {
  id: string;
  label: string;
  sub: string;
  outside: boolean;
  leaving: boolean;
  exit: string | null;
  r: number;
  x: number;
  y: number;
}

const label = (id: string) => memberById(id)?.name ?? CONTACTS.find((c) => c.id === id)?.name ?? id;
const strength = (a: string, b: string) => EDGE_STRENGTH[a + "|" + b] ?? EDGE_STRENGTH[b + "|" + a] ?? 1;
const short = (text: string, max = 26) => (text.length > max ? text.slice(0, max - 1) + "…" : text);
const initials = (name: string) =>
  name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

/** Where a line from `from` towards `to` meets the outline of `from` (a circle, or a square for outside contacts). */
function edgePoint(from: Node, to: Node): { x: number; y: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const reach = from.outside ? from.r / Math.max(Math.abs(ux), Math.abs(uy)) : from.r;
  return { x: from.x + ux * (reach + 1), y: from.y + uy * (reach + 1) };
}

/** Bigger node = more shared knowledge with the rest of the map. */
function radius(id: string, center: boolean): number {
  const weight = EDGES.filter(([a, b]) => a === id || b === id).reduce((sum, [a, b]) => sum + strength(a, b), 0);
  return 13 + Math.min(weight, 10) * 1.4 + (center ? 5 : 0);
}

function layout(center: string, gone: ReadonlySet<string>, leaving: ReadonlyMap<string, string>): Node[] {
  const ids = [...MEMBERS.map((m) => m.id).filter((id) => !gone.has(id)), ...CONTACTS.map((c) => c.id)];
  const near = new Set(EDGES.flatMap(([a, b]) => (a === center ? [b] : b === center ? [a] : [])));
  const ring1 = ids.filter((i) => near.has(i));
  const ring2 = ids.filter((i) => i !== center && !near.has(i));
  const place = (list: string[], rx: number, ry: number, offset: number) =>
    list.map((id, i) => {
      const a = offset + (i / Math.max(list.length, 1)) * Math.PI * 2;
      return [id, CX + Math.cos(a) * rx, CY + Math.sin(a) * ry] as const;
    });
  const pos = [
    [center, CX, CY] as const,
    ...place(ring1, 215, 140, -Math.PI / 2),
    ...place(ring2, 350, 205, -Math.PI / 3),
  ];
  return pos.map(([id, x, y]) => {
    const c = CONTACTS.find((k) => k.id === id);
    const exit = leaving.get(id) ?? null;
    return {
      id,
      label: label(id),
      sub: c ? c.topic : (memberById(id)?.role ?? ""),
      outside: Boolean(c),
      leaving: exit !== null,
      exit,
      r: radius(id, id === center),
      x,
      y,
    };
  });
}

/** Relationship map of the team and its outside contacts, centred on the selected person. */
export function TeamMap({ focusId, onFocus }: { focusId: string; onFocus: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const left = useLeaving();
  const last = STEPS.length - 1;
  const nodes = useMemo(
    () =>
      layout(
        focusId,
        new Set(left.filter((l) => l.step === last).map((l) => l.id)),
        new Map(left.filter((l) => l.step < last).map((l) => [l.id, l.exit])),
      ),
    [focusId, left, last],
  );
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const shown = (n: Node) => filter === "all" || n.id === focusId || n.outside;

  const activeId = hoverId ?? focusId;
  const active = byId.get(activeId);
  const neighbours = new Set(EDGES.flatMap(([a, b]) => (a === activeId ? [b] : b === activeId ? [a] : [])));
  const move = reduceMotion ? { duration: 0 } : { type: "spring" as const, stiffness: 120, damping: 20 };

  const focus = byId.get(focusId);
  const member = memberById(focusId);
  const focusLinks = EDGES.flatMap(([a, b]) => (a === focusId ? [b] : b === focusId ? [a] : []))
    .map((id) => ({ id, node: byId.get(id), power: strength(focusId, id) }))
    .filter((l) => l.node)
    .sort((x, y) => y.power - x.power);

  const keyActivate = (id: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onFocus(id);
    }
  };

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
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="relative">
		
		<p className="pointer-events-none absolute top-3 left-3 z-10 text-xs text-app-text-subtle">
			Click a team member to centre the map on them.
		</p>
		
        <ul
          className="absolute bottom-3 left-3 z-10 space-y-1.5 rounded-lg border border-app-border bg-app-surface/85 px-3 py-2 text-xs text-app-text-muted backdrop-blur-sm"
          aria-label="Legend"
        >
          <li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-app-brand" />Team</li>
          <li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-[3px] border-2 border-app-text-muted" />External</li>
          <li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-app-danger-solid" />Leaving</li>
          <li className="flex items-center gap-2"><i className="block h-0.5 w-3 bg-app-text-muted" /><i className="block h-1 w-4 rounded bg-app-text-muted" />Shared knowledge</li>
        </ul>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full rounded-xl bg-app-surface-muted/40"
          role="group"
          aria-label="Relationship map"
        >
          <style>{`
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
          `}</style>
          {EDGES.map(([a, b]) => {
            const p = byId.get(a);
            const q = byId.get(b);
            if (!p || !q || !shown(p) || !shown(q)) return null;
            const hot = a === activeId || b === activeId;
            const tone = hot ? (active?.leaving ? "stroke-app-danger-solid" : "stroke-app-brand") : "stroke-app-border-strong";
            const start = edgePoint(p, q);
            const end = edgePoint(q, p);
            return (
              <motion.line
                key={a + b}
                initial={false}
                animate={{ x1: start.x, y1: start.y, x2: end.x, y2: end.y, opacity: hot ? 1 : 0.45 }}
                transition={move}
                className={tone}
                strokeWidth={0.3 + strength(a, b) * (hot ? 0.5 : 0.35)}
                strokeLinecap="round"
              />
            );
          })}

          {nodes.filter(shown).map((n) => {
            const isFocus = n.id === focusId;
            const dim = n.id !== activeId && !neighbours.has(n.id);
            const clickable = !n.outside;
            const tone = n.leaving
              ? "fill-app-danger-solid stroke-app-danger-solid"
              : n.outside
                ? "fill-app-surface stroke-app-text-muted"
                : "fill-app-brand stroke-app-brand";
            const sub = n.leaving && n.exit ? "Leaving in " + daysUntil(n.exit) + " days" : short(n.sub);
            return (
              <motion.g
                key={n.id}
                initial={false}
                animate={{ x: n.x, y: n.y }}
                transition={move}
                role={clickable ? "button" : "img"}
                tabIndex={clickable ? 0 : undefined}
                aria-label={n.label + ", " + n.sub + (n.leaving ? ", leaving" : "")}
                aria-pressed={clickable ? isFocus : undefined}
                onClick={() => clickable && onFocus(n.id)}
                onKeyDown={clickable ? keyActivate(n.id) : undefined}
                onMouseEnter={() => setHoverId(n.id)}
                onMouseLeave={() => setHoverId(null)}
                onFocus={() => setHoverId(n.id)}
                onBlur={() => setHoverId(null)}
                className={"group outline-none " + (clickable ? "cursor-pointer" : "")}
              >
                <g style={{ opacity: dim ? 0.28 : 1, transition: "opacity 200ms" }}>
                  {n.leaving && !reduceMotion && (
                    <circle r={n.r + 2} className="team-map-pulse fill-app-danger-solid" />
                  )}
                  {n.leaving && <circle r={n.r + 6} className="fill-app-danger-bg stroke-app-danger-border" strokeWidth={1} />}
                  {isFocus && !n.leaving && <circle r={n.r + 7} className="fill-app-brand-soft stroke-app-brand-border" strokeWidth={1} />}
                  <circle r={n.r + 9} className="fill-transparent stroke-app-brand opacity-0 group-focus-visible:opacity-100" strokeWidth={2} />
                  {n.outside ? (
                    <rect x={-n.r} y={-n.r} width={n.r * 2} height={n.r * 2} rx={7} strokeWidth={2} strokeDasharray="4 3" className={tone} />
                  ) : (
                    <circle r={n.r} strokeWidth={2} className={tone} />
                  )}
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={(n.outside ? "fill-app-text-muted" : "fill-app-text-inverse") + " pointer-events-none text-[11px] font-semibold"}
                  >
                    {initials(n.label)}
                  </text>
                  <text
                    y={n.r + (n.leaving ? 20 : 16)}
                    textAnchor="middle"
                    style={{ paintOrder: "stroke" }}
                    strokeWidth={4}
                    strokeLinejoin="round"
                    className="pointer-events-none fill-app-text stroke-app-surface text-[12px] font-semibold"
                  >
                    {n.label}
                  </text>
                  <text
                    y={n.r + (n.leaving ? 34 : 30)}
                    textAnchor="middle"
                    style={{ paintOrder: "stroke" }}
                    strokeWidth={4}
                    strokeLinejoin="round"
                    className={
                      "pointer-events-none stroke-app-surface text-[10px] " +
                      (n.leaving ? "fill-app-danger-text font-semibold" : "fill-app-text-muted")
                    }
                  >
                    {sub}
                  </text>
                </g>
              </motion.g>
            );
          })}
        </svg>
        </div>

        <aside aria-live="polite" className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
          <div>
            <h3 className="text-base font-semibold text-app-text">{focus?.label ?? label(focusId)}</h3>
            <p className="text-sm text-app-text-muted">{member?.role}</p>
          </div>
          {focus?.leaving && focus.exit && (
            <Badge variant="danger">Leaves {formatDate(focus.exit)}</Badge>
          )}
          {member && <p className="text-sm leading-relaxed text-app-text-muted">{member.summary}</p>}
          <div>
            <p className="mb-1.5 text-xs font-semibold tracking-wide text-app-text-subtle uppercase">
              Shares knowledge with
            </p>
            <ul className="space-y-1">
              {focusLinks.map(({ id, node, power }) => (
                <li key={id}>
                  <button
                    type="button"
                    disabled={node?.outside}
                    onClick={() => onFocus(id)}
                    onMouseEnter={() => setHoverId(id)}
                    onMouseLeave={() => setHoverId(null)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-sm text-app-text enabled:hover:bg-app-surface-muted"
                  >
                    <span className="truncate">{node?.label}</span>
                    <span className="flex shrink-0 gap-0.5" aria-label={"Overlap " + power + " of 3"}>
                      {[1, 2, 3].map((i) => (
                        <i key={i} className={"h-1.5 w-3 rounded-full " + (i <= power ? (focus?.leaving ? "bg-app-danger-solid" : "bg-app-brand") : "bg-app-border")} />
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </PmCard>
  );
}
