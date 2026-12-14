import type { KnowledgeLine } from "../../services/departureService";

export interface KnowledgeStats {
  /** Lines of code the interview was about. */
  total: number;
  answered: number;
  sure: number;
  thinkSo: number;
  guess: number;
  open: number;
  /** Things the leaver told that are not about a line. */
  beyondCode: number;
}

/** Counts how much of a leaver's knowledge is taken, by how sure the leaver was. */
export function summarize(lines: KnowledgeLine[]): KnowledgeStats {
  const code = lines.filter((l) => l.place !== null);
  const count = (confidence: KnowledgeLine["confidence"]) =>
    code.filter((l) => l.confidence === confidence).length;
  const open = count(null);
  return {
    total: code.length,
    answered: code.length - open,
    sure: count("sure"),
    thinkSo: count("think-so"),
    guess: count("guess"),
    open,
    beyondCode: lines.length - code.length,
  };
}
