/** How far a departure has come; mirrors the backend's DepartureStep. */
export type DepartureStep = "MARKED" | "INTERVIEW_READY" | "KNOWLEDGE_ADDED" | "COMPLETE";

export interface TeamMapDeparture {
  id: string;
  /** `yyyy-MM-dd`. */
  lastDay: string;
  /** Days from today to the last day; negative once it has passed. */
  daysLeft: number;
  step: DepartureStep;
}

export interface TeamMapNode {
  id: string;
  /** `member` today; `contact` is reserved for people outside the team. */
  kind: "member" | "contact";
  name: string;
  role: string | null;
  /** Files this person knows. */
  files: number;
  /** Files only this person knows. */
  soleKnowerFiles: number;
  departure: TeamMapDeparture | null;
}

export interface TeamMapEdge {
  a: string;
  b: string;
  /** 0 to 1, relative to the strongest link of this map. */
  strength: number;
  sharedFiles: number;
}

export interface TeamMap {
  asOf: string;
  nodes: TeamMapNode[];
  edges: TeamMapEdge[];
  /** Identities in the evidence that carry knowledge but belong to no member. */
  unlinkedIdentities: number;
}

/** A member who knows an external contact; `strength` is 1 (acquainted) to 3 (the one to ask). */
export interface ExternalContactLink {
  memberId: string;
  memberName: string;
  strength: number;
}

/** A company or person outside the team, entered by a manager. */
export interface ExternalContact {
  id: string;
  name: string;
  person: string | null;
  topic: string | null;
  links: ExternalContactLink[];
}

/** What a manager enters of an external contact. */
export interface ExternalContactInput {
  name: string;
  person: string | null;
  topic: string | null;
  links: { memberId: string; strength: number }[];
}
