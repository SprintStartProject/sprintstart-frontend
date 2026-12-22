import type { Departure } from "../../../../src/services/departureService";
import type { TeamMap, TeamMapNode } from "../../../../src/services/teamMapTypes";

export const BASE = "/api/v1/projects/proj1/offboarding";

export function member(id: string, name: string, extra: Partial<TeamMapNode> = {}): TeamMapNode {
  return {
    id,
    kind: "member",
    name,
    role: "Engineer",
    files: 4,
    soleKnowerFiles: 1,
    departure: null,
    ...extra,
  };
}

export function contact(id: string, name: string): TeamMapNode {
  return member(id, name, { kind: "contact", role: "Partner", files: 0, soleKnowerFiles: 0 });
}

export const edge = (a: string, b: string, strength = 0.5) => ({
  a,
  b,
  strength,
  sharedFiles: 3,
});

export function teamMap(extra: Partial<TeamMap> = {}): TeamMap {
  return {
    asOf: "2026-12-01T00:00:00Z",
    nodes: [
      member("ada", "Ada Lovelace", {
        departure: { id: "d1", lastDay: "2027-01-31", daysLeft: 40, step: "MARKED" },
      }),
      member("ben", "Ben Franklin"),
      member("cleo", "Cleo Young", { files: 0 }),
      contact("bank", "Nordbank"),
    ],
    edges: [edge("ada", "ben", 1), edge("ben", "bank", 0.2)],
    unlinkedIdentities: 2,
    ...extra,
  };
}

export function departure(extra: Partial<Departure> = {}): Departure {
  return {
    id: "d1",
    memberId: "ada",
    displayName: "Ada Lovelace",
    lastDay: "2027-01-31",
    daysLeft: 40,
    step: "MARKED",
    createdAt: "2026-12-01T00:00:00Z",
    ...extra,
  };
}
