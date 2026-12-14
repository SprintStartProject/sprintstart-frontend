import type { KnowledgeLine } from "../../services/departureService";

export type LineStatus = "sure" | "think-so" | "guess" | "proposed" | "open";

/** The fill of a line's mark, by how sure the leaver was; purple while only their agent has answered. */
export const STATUS_FILL: Record<LineStatus, string> = {
  sure: "bg-app-success-solid",
  "think-so": "bg-app-warning-solid",
  guess: "bg-app-danger-solid",
  proposed: "bg-app-purple-text",
  open: "bg-app-border-strong",
};

export const STATUS_LABEL: Record<LineStatus, string> = {
  sure: "Sure",
  "think-so": "Think so",
  guess: "Guess",
  proposed: "Waiting for the leaver",
  open: "Open",
};

export function statusOf(line: KnowledgeLine): LineStatus {
  if (line.state === "PROPOSED") return "proposed";
  return line.confidence ?? "open";
}
