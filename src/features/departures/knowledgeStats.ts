import type { KnowledgeLine } from "../../services/departureService";

export interface KnowledgeStats {
  /** Lines of code the interview was about. */
  total: number;
  /** Lines the leaver said or confirmed; an answer of their agent counts only once they confirm it. */
  answered: number;
  sure: number;
  thinkSo: number;
  guess: number;
  /** Lines the leaver's agent answered and the leaver has not confirmed yet. */
  proposed: number;
  open: number;
  /** Things the leaver told that are not about a line. */
  beyondCode: number;
}

/** Counts how much of a leaver's knowledge is taken, by how sure the leaver was. */
export function summarize(lines: KnowledgeLine[]): KnowledgeStats {
  const code = lines.filter((l) => l.place !== null);
  const confirmed = code.filter((l) => l.state === "CONFIRMED");
  const count = (confidence: KnowledgeLine["confidence"]) =>
    confirmed.filter((l) => l.confidence === confidence).length;
  const inState = (state: KnowledgeLine["state"]) => code.filter((l) => l.state === state).length;
  return {
    total: code.length,
    answered: confirmed.length,
    sure: count("sure"),
    thinkSo: count("think-so"),
    guess: count("guess"),
    proposed: inState("PROPOSED"),
    open: inState("OPEN"),
    beyondCode: lines.length - code.length,
  };
}
