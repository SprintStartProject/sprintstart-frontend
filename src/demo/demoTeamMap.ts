import { demoDepartures } from "./demoDepartures";
import { CONTACTS, EDGE_STRENGTH, EDGES, MEMBERS } from "./leavingData";
import type { ExternalContact, TeamMap } from "../services/teamMapTypes";

/** The team map of the built-in test data, shaped like the backend's answer. */
export function demoTeamMap(): TeamMap {
  const degree = (id: string) => EDGES.filter(([a, b]) => a === id || b === id).length;
  return {
    asOf: new Date().toISOString(),
    nodes: [
      ...MEMBERS.map((m) => {
        const leaving = demoDepartures().find((d) => d.memberId === m.id);
        return {
          id: m.id,
          kind: "member" as const,
          name: m.name,
          role: m.role,
          files: degree(m.id) * 12,
          soleKnowerFiles: degree(m.id) * 2,
          departure: leaving
            ? {
                id: leaving.id,
                lastDay: leaving.lastDay,
                daysLeft: leaving.daysLeft,
                step: leaving.step,
              }
            : null,
        };
      }),
      ...CONTACTS.map((c) => ({
        id: c.id,
        kind: "contact" as const,
        name: c.name,
        role: c.topic,
        files: 0,
        soleKnowerFiles: 0,
        departure: null,
      })),
    ],
    edges: EDGES.map(([a, b]) => {
      const power = EDGE_STRENGTH[a + "|" + b] ?? 1;
      return { a, b, strength: (power - 1) / 2, sharedFiles: power * 8 };
    }),
    unlinkedIdentities: 0,
  };
}

/** The external contacts of the built-in test data; changes are not kept in demo mode. */
export function demoContacts(): ExternalContact[] {
  return CONTACTS.map((c) => ({
    id: c.id,
    name: c.name,
    person: c.org,
    topic: c.topic,
    links: EDGES.flatMap(([a, b]) => (a === c.id ? [b] : b === c.id ? [a] : [])).map((id) => ({
      memberId: id,
      memberName: MEMBERS.find((m) => m.id === id)?.name ?? id,
      strength: EDGE_STRENGTH[id + "|" + c.id] ?? EDGE_STRENGTH[c.id + "|" + id] ?? 1,
    })),
  }));
}
