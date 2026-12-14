import type { KnowledgeLine } from "../../services/departureService";

export type LineStatus = "sure" | "think-so" | "guess" | "open";

/** The fill of a line's mark, by how sure the leaver was; grey while the line is open. */
export const STATUS_FILL: Record<LineStatus, string> = {
  sure: "bg-app-success-solid",
  "think-so": "bg-app-warning-solid",
  guess: "bg-app-danger-solid",
  open: "bg-app-border-strong",
};

export const STATUS_LABEL: Record<LineStatus, string> = {
  sure: "Sure",
  "think-so": "Think so",
  guess: "Guess",
  open: "Open",
};

export function statusOf(line: KnowledgeLine): LineStatus {
  return line.confidence ?? "open";
}
