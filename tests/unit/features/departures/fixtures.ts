import type { Departure, KnowledgeLine } from "../../../../src/services/departureService";
import type { MemberMatch } from "../../../../src/services/offboardingTypes";

export const hiro: Departure = {
  id: "d1",
  memberId: "m1",
  displayName: "Hiro Tanaka",
  lastDay: "2026-12-31",
  daysLeft: 17,
  step: "KNOWLEDGE_ADDED",
  createdAt: "2026-12-14T09:00:00Z",
};

export const sure: KnowledgeLine = {
  place: "src/Retry.kt:12",
  link: "https://github.com/acme/pay/blob/abc/src/Retry.kt#L12",
  excerpt: "val max = 7",
  confidence: "sure",
  question: "Why 7?",
  answer: "The provider allows seven",
  state: "CONFIRMED",
};

export const thinkSo: KnowledgeLine = {
  place: "src/Job.kt:88",
  link: null,
  excerpt: "maxBatch = 640",
  confidence: "think-so",
  question: "Why 640?",
  answer: "The endpoint limit",
  state: "CONFIRMED",
};

export const guess: KnowledgeLine = {
  ...thinkSo,
  place: "src/Net.kt:3",
  confidence: "guess",
  answer: "Maybe a timeout",
};

export const proposed: KnowledgeLine = {
  ...thinkSo,
  place: "src/Batch.kt:9",
  answer: "From my agent's notes",
  state: "PROPOSED",
};

export const open: KnowledgeLine = {
  place: "src/Pay.kt:5",
  link: null,
  excerpt: "// do not reorder",
  confidence: null,
  question: null,
  answer: null,
  state: "OPEN",
};

export const beyondCode: KnowledgeLine = {
  place: null,
  link: null,
  excerpt: null,
  confidence: "sure",
  question: "Whom do you call when the export fails?",
  answer: "The bank desk",
  state: "CONFIRMED",
};

export function member(id: string, name: string): MemberMatch {
  return {
    member: id,
    displayName: name,
    githubLogin: null,
    matched: true,
    identities: [],
    suggestions: [],
  };
}

export const MEMBERS = [member("m1", "Hiro Tanaka"), member("m2", "Mara Lindqvist")];
