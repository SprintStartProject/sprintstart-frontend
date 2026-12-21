import { useMemo, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SegmentedTabs } from "../../components/ui/SegmentedTabs";
import { PmCard } from "../pm-area/components/PmCard";
import { Badge } from "../../components/ui/Badge";
import { useProjectContext } from "../projects/useProjectContext";
import type { TeamMap as TeamMapData, TeamMapEdge } from "../../services/teamMapTypes";
import { formatDate } from "./format";
import { ExternalContactsPanel } from "./ExternalContactsPanel";
import { forceLayout } from "./forceLayout";
import { useTeamMap } from "./useTeamMap";

type Filter = "all" | "external";
const W = 860;
const H = 560;
const CX = W / 2;
const CY = H / 2;
/** Above this many people rings get too tight and the map switches to a force-directed layout. */
const RING_LIMIT = 12;
/** How many of each person's strongest links a large map draws while they are not selected. */
const BACKBONE = 2;

interface Node {
  id: string;
  label: string;
  sub: string;
  outside: boolean;
  leaving: boolean;
  exit: string | null;
  daysLeft: number | null;
  r: number;
  x: number;
  y: number;
}

/** A link between two shown people; `power` runs from 1 (light) to 3 (heavy). */
interface Link {
  a: string;
  b: string;
  power: number;
  files: number;
}

const short = (text: string, max = 26) => (text.length > max ? text.slice(0, max - 1) + "…" : text);
const initials = (name: string) =>
  name.split(" ").filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
const powerOf = (edge: TeamMapEdge) => 1 + 2 * Math.min(Math.max(edge.strength, 0), 1);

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
function radius(id: string, links: readonly Link[], center: boolean): number {
  const weight = links.filter((l) => l.a === id || l.b === id).reduce((sum, l) => sum + l.power, 0);
  return 13 + Math.min(weight, 10) * 1.4 + (center ? 5 : 0);
}

const neighboursOf = (id: string, links: readonly Link[]) =>
  new Set(links.flatMap((l) => (l.a === id ? [l.b] : l.b === id ? [l.a] : [])));

/** Centre first, then those it shares knowledge with on an inner ring, then everybody else further out. */
function layout(data: TeamMapData, center: string, links: readonly Link[]): Node[] {
  const near = neighboursOf(center, links);
  const ids = data.nodes.map((n) => n.id);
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
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  return pos.flatMap(([id, x, y]) => {
    const n = byId.get(id);
    if (!n) return [];
    const dep = n.departure;
    return [
      {
        id,
        label: n.name,
        sub: n.role ?? "",
        outside: n.kind === "contact",
        leaving: dep !== null,
        exit: dep?.lastDay ?? null,
        daysLeft: dep?.daysLeft ?? null,
        r: radius(id, links, id === center),
        x,
        y,
      },
    ];
  });
}

/** The layout of a large team: positions depend on who shares knowledge, not on who is selected. */
function crowdedLayout(data: TeamMapData, links: readonly Link[]): Node[] {
  const sized = data.nodes.map((n) => ({ id: n.id, r: 9 + radius(n.id, links, false) * 0.25 }));
  const positions = forceLayout(sized, links, { width: W, height: H });
  return data.nodes.map((n, i) => {
    const dep = n.departure;
    return {
      id: n.id,
      label: n.name,
      sub: n.role ?? "",
      outside: n.kind === "contact",
      leaving: dep !== null,
      exit: dep?.lastDay ?? null,
      daysLeft: dep?.daysLeft ?? null,
      r: sized[i]?.r ?? 12,
      x: positions.get(n.id)?.x ?? CX,
      y: positions.get(n.id)?.y ?? CY,
    };
  });
}

/** Everybody's strongest links, so that a large map shows its shape without turning into a mesh. */
function backbone(links: readonly Link[]): Set<Link> {
  const taken = new Map<string, number>();
  const kept = new Set<Link>();
  [...links]
    .sort((a, b) => b.power - a.power)
    .forEach((l) => {
      const a = taken.get(l.a) ?? 0;
      const b = taken.get(l.b) ?? 0;
      if (a >= BACKBONE && b >= BACKBONE) return;
      taken.set(l.a, a + 1);
      taken.set(l.b, b + 1);
      kept.add(l);
    });
  return kept;
}

/** Relationship map of the team, centred on the selected person; a member with no selection starts on the next leaver. */
export function TeamMap({ focusId, onFocus }: { focusId: string | null; onFocus: (id: string) => void }) {
  const { selectedProjectId } = useProjectContext();
  const map = useTeamMap(selectedProjectId || "");

  if (map.loading) {
    return (
      <PmCard>
        <p className="text-sm text-app-text-muted" role="status">Loading team map…</p>
      </PmCard>
    );
  }
  if (map.error || !map.data) {
    return (
      <PmCard>
        <p className="text-sm text-app-danger-text" role="alert">The team map could not be loaded.</p>
      </PmCard>
    );
  }
  if (map.data.nodes.length === 0) {
    return (
      <PmCard>
        <p className="text-sm text-app-text-muted">This project has no members yet.</p>
      </PmCard>
    );
  }
  return <TeamMapView projectId={selectedProjectId} data={map.data} focusId={focusId} onFocus={onFocus} />;
}

function TeamMapView({
  projectId,
  data,
  focusId: requested,
  onFocus,
}: {
  projectId: string;
  data: TeamMapData;
  focusId: string | null;
  onFocus: (id: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  // A finished departure is gone from the team and so from the map.
  const present = useMemo<TeamMapData>(() => {
    const gone = new Set(data.nodes.filter((n) => n.departure?.step === "COMPLETE").map((n) => n.id));
    return {
      ...data,
      nodes: data.nodes.filter((n) => !gone.has(n.id)),
      edges: data.edges.filter((e) => !gone.has(e.a) && !gone.has(e.b)),
    };
  }, [data]);

  const links = useMemo<Link[]>(
    () => present.edges.map((e) => ({ a: e.a, b: e.b, power: powerOf(e), files: e.sharedFiles })),
    [present],
  );
  // The external view is about contact with the outside: every contact and every member linked to one.
  const externalIds = new Set(present.nodes.filter((n) => n.kind === "contact").map((n) => n.id));
  const externalOnly = filter === "external" && externalIds.size > 0;
  const isExternalLink = (l: Link) => externalIds.has(l.a) || externalIds.has(l.b);
  const inTouch = new Set(links.filter(isExternalLink).flatMap((l) => [l.a, l.b]));
  // Only somebody the current view is about can be selected; the choice made elsewhere is kept for the way back.
  const selectable = externalOnly
    ? present.nodes.filter((n) => n.kind === "member" && inTouch.has(n.id))
    : present.nodes;
  const focusId =
    selectable.find((n) => n.id === requested)?.id ??
    selectable.find((n) => n.departure)?.id ??
    selectable[0]?.id ??
    "";
  const crowded = present.nodes.length > RING_LIMIT;
  // The force layout is computed once per data set; selecting somebody must not move the map.
  const settled = useMemo(() => (crowded ? crowdedLayout(present, links) : null), [crowded, present, links]);
  const nodes = useMemo(() => settled ?? layout(present, focusId, links), [settled, present, focusId, links]);
  const strongest = useMemo(() => backbone(links), [links]);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const hasOutside = nodes.some((n) => n.outside);
  const shown = (n: Node) => !externalOnly || n.outside || inTouch.has(n.id);

  const activeId = hoverId ?? focusId;
  const active = byId.get(activeId);
  const neighbours = neighboursOf(activeId, links);
  const move = reduceMotion ? { duration: 0 } : { type: "spring" as const, stiffness: 120, damping: 20 };

  const focus = byId.get(focusId);
  const focusNode = present.nodes.find((n) => n.id === focusId);
  const focusLinks = links
    .flatMap((l) => (l.a === focusId ? [{ id: l.b, power: l.power, files: l.files }] : l.b === focusId ? [{ id: l.a, power: l.power, files: l.files }] : []))
    .map((l) => ({ ...l, node: byId.get(l.id) }))
    .filter((l) => l.node)
    .sort((x, y) => y.power - x.power);
  const listed = externalOnly ? focusLinks.filter((l) => l.node?.outside) : focusLinks;

  const keyActivate = (id: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onFocus(id);
    }
  };

  return (
    <PmCard>
      {hasOutside && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <SegmentedTabs
            value={filter}
            onChange={setFilter}
            layoutId="team-map-filter"
            ariaLabel="Team map filter"
            options={[
              { value: "all", label: "All" },
              { value: "external", label: "External" },
            ]}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="relative">
          <p className="pointer-events-none absolute top-3 left-3 z-10 text-xs text-app-text-subtle">
            {crowded ? "Click a team member to highlight their links." : "Click a team member to centre the map on them."}
          </p>

          <ul
            className="absolute bottom-3 left-3 z-10 space-y-1.5 rounded-lg border border-app-border bg-app-surface/85 px-3 py-2 text-xs text-app-text-muted backdrop-blur-sm"
            aria-label="Legend"
          >
            <li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-app-brand" />Team</li>
            {hasOutside && (
              <li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-[3px] border-2 border-app-text-muted" />External</li>
            )}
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
            {links.map((l) => {
              const p = byId.get(l.a);
              const q = byId.get(l.b);
              if (!p || !q || !shown(p) || !shown(q) || (externalOnly && !isExternalLink(l))) return null;
              const hot = l.a === activeId || l.b === activeId;
              if (!externalOnly && crowded && !hot && !strongest.has(l)) return null;
              const tone = hot ? (active?.leaving ? "stroke-app-danger-solid" : "stroke-app-brand") : "stroke-app-border-strong";
              const start = edgePoint(p, q);
              const end = edgePoint(q, p);
              return (
                <motion.line
                  key={l.a + l.b}
                  initial={false}
                  animate={{ x1: start.x, y1: start.y, x2: end.x, y2: end.y, opacity: hot ? 1 : externalOnly ? 0.8 : crowded ? 0.25 : 0.45 }}
                  transition={move}
                  className={tone}
                  strokeWidth={0.3 + l.power * (hot ? 0.5 : 0.35)}
                  strokeLinecap="round"
                />
              );
            })}

            {nodes.filter(shown).map((n) => {
              const isFocus = n.id === focusId;
              const dim = !externalOnly && n.id !== activeId && !neighbours.has(n.id);
              const clickable = !n.outside;
              // A large map names only who matters right now; everybody else shows initials until hovered.
              const named = !crowded || externalOnly || n.id === activeId || n.leaving || neighbours.has(n.id);
              const detailed = !crowded || n.id === activeId || n.leaving;
              const tone = n.leaving
                ? "fill-app-danger-solid stroke-app-danger-solid"
                : n.outside
                  ? "fill-app-surface stroke-app-text-muted"
                  : "fill-app-brand stroke-app-brand";
              const sub =
                n.leaving && n.daysLeft !== null
                  ? n.daysLeft >= 0
                    ? "Leaving in " + n.daysLeft + " days"
                    : "Left"
                  : short(n.sub);
              return (
                <motion.g
                  key={n.id}
                  initial={false}
                  animate={{ x: n.x, y: n.y }}
                  transition={move}
                  role={clickable ? "button" : "img"}
                  tabIndex={clickable ? 0 : undefined}
                  aria-label={n.label + (n.sub ? ", " + n.sub : "") + (n.leaving ? ", leaving" : "")}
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
                    {named && (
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
                    )}
                    {detailed && (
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
                    )}
                  </g>
                </motion.g>
              );
            })}
          </svg>
        </div>

        <aside aria-live="polite" className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
          <div>
            <h3 className="text-base font-semibold text-app-text">{focus?.label ?? "No external contact yet"}</h3>
            {focusNode?.role && <p className="text-sm text-app-text-muted">{focusNode.role}</p>}
          </div>
          {focus?.leaving && focus.exit && <Badge variant="danger">Leaves {formatDate(focus.exit)}</Badge>}
          {focusNode && (
            <p className="text-sm leading-relaxed text-app-text-muted">
              {focusNode.files === 0
                ? "No traces in the connected sources yet."
                : `Knows ${focusNode.files} files, ${focusNode.soleKnowerFiles} of them nobody else does.`}
            </p>
          )}
          <div>
            <p className="mb-1.5 text-xs font-semibold tracking-wide text-app-text-subtle uppercase">
              {externalOnly ? "External contacts" : "Shares knowledge with"}
            </p>
            {listed.length === 0 ? (
              <p className="text-sm text-app-text-muted">Nobody yet.</p>
            ) : (
              <ul className="space-y-1">
                {listed.map(({ id, node, power, files }) => (
                  <li key={id}>
                    <button
                      type="button"
                      disabled={node?.outside}
                      onClick={() => onFocus(id)}
                      onMouseEnter={() => setHoverId(id)}
                      onMouseLeave={() => setHoverId(null)}
                      title={files + " shared files"}
                      className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-sm text-app-text enabled:hover:bg-app-surface-muted"
                    >
                      <span className="truncate">{node?.label}</span>
                      <span className="flex shrink-0 gap-0.5" aria-label={"Overlap " + Math.round(power) + " of 3"}>
                        {[1, 2, 3].map((i) => (
                          <i key={i} className={"h-1.5 w-3 rounded-full " + (i <= Math.round(power) ? (focus?.leaving ? "bg-app-danger-solid" : "bg-app-brand") : "bg-app-border")} />
                        ))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {present.unlinkedIdentities > 0 && (
            <p className="text-xs text-app-text-subtle">
              {present.unlinkedIdentities} identities in the sources are not linked to a member; their knowledge is not on this map.
            </p>
          )}
        </aside>
      </div>

      <ExternalContactsPanel
        projectId={projectId}
        members={present.nodes.filter((n) => n.kind === "member").map((n) => ({ id: n.id, name: n.name }))}
      />
    </PmCard>
  );
}
