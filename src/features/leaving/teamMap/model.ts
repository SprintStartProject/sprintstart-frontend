import type { TeamMap, TeamMapEdge, TeamMapNode } from "../../../services/teamMapTypes";

export type Filter = "all" | "external";

/** A person or outside contact where it is drawn. */
export interface Node {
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
export interface Link {
  a: string;
  b: string;
  power: number;
  files: number;
}

/** How many of each person's strongest links a large map draws while they are not selected. */
const BACKBONE = 2;

export const short = (text: string, max = 26) =>
  text.length > max ? text.slice(0, max - 1) + "…" : text;

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const powerOf = (edge: TeamMapEdge) => 1 + 2 * Math.min(Math.max(edge.strength, 0), 1);

export const linksOf = (data: TeamMap): Link[] =>
  data.edges.map((e) => ({ a: e.a, b: e.b, power: powerOf(e), files: e.sharedFiles }));

/** A finished departure is gone from the team and so from the map. */
export function presentOf(data: TeamMap): TeamMap {
  const gone = new Set(data.nodes.filter((n) => n.departure?.step === "COMPLETE").map((n) => n.id));
  return {
    ...data,
    nodes: data.nodes.filter((n) => !gone.has(n.id)),
    edges: data.edges.filter((e) => !gone.has(e.a) && !gone.has(e.b)),
  };
}

function otherEnd(link: Link, id: string): string | null {
  if (link.a === id) return link.b;
  return link.b === id ? link.a : null;
}

export const neighboursOf = (id: string, links: readonly Link[]) =>
  new Set(links.flatMap((l) => otherEnd(l, id) ?? []));

/** The links of one person, heaviest first. */
export function linksFrom(id: string, links: readonly Link[]) {
  return links
    .flatMap((l) => {
      const other = otherEnd(l, id);
      return other === null ? [] : [{ id: other, power: l.power, files: l.files }];
    })
    .sort((x, y) => y.power - x.power);
}

/** Everybody's strongest links, so that a large map shows its shape without turning into a mesh. */
export function backbone(links: readonly Link[]): Set<Link> {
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

/**
 * What the current filter is about. The external view shows contact with the outside: every contact
 * and every member linked to one. Only somebody that view is about can be selected.
 */
export function viewOf(data: TeamMap, links: readonly Link[], filter: Filter) {
  const contacts = new Set(data.nodes.filter((n) => n.kind === "contact").map((n) => n.id));
  const externalOnly = filter === "external" && contacts.size > 0;
  const isExternalLink = (l: Link) => contacts.has(l.a) || contacts.has(l.b);
  const inTouch = new Set(links.filter(isExternalLink).flatMap((l) => [l.a, l.b]));
  const selectable: TeamMapNode[] = externalOnly
    ? data.nodes.filter((n) => n.kind === "member" && inTouch.has(n.id))
    : data.nodes;
  const shows = (id: string) => !externalOnly || contacts.has(id) || inTouch.has(id);
  return { hasContacts: contacts.size > 0, externalOnly, isExternalLink, selectable, shows };
}

/** The requested person if the view allows it, else the next leaver, else anybody. */
export function pickFocus(selectable: readonly TeamMapNode[], requested: string | null): string {
  const found =
    selectable.find((n) => n.id === requested) ??
    selectable.find((n) => n.departure) ??
    selectable[0];
  return found?.id ?? "";
}
