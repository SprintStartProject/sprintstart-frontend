import { NotebookPen } from "lucide-react";
import type { KnowledgeStats } from "../knowledgeStats";
import { STATUS_FILL, STATUS_LABEL, type LineStatus } from "../lineStatus";

const MARKS: { status: LineStatus; count: (s: KnowledgeStats) => number }[] = [
  { status: "sure", count: (s) => s.sure },
  { status: "think-so", count: (s) => s.thinkSo },
  { status: "guess", count: (s) => s.guess },
  { status: "proposed", count: (s) => s.proposed },
  { status: "open", count: (s) => s.open },
];

/** What each colour counts, as a coloured dot, a number and its name. */
export function KnowledgeLegend({ stats }: { stats: KnowledgeStats }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {MARKS.filter(({ status }) => status !== "proposed" || stats.proposed > 0).map(
        ({ status, count }) => (
          <li
            key={status}
            title={STATUS_LABEL[status]}
            className="flex items-center gap-1.5 text-sm"
          >
            <span className={`h-2.5 w-2.5 rounded-full ${STATUS_FILL[status]}`} aria-hidden />
            <span className="font-semibold text-app-text">{count(stats)}</span>
            <span className="text-app-text-muted">{STATUS_LABEL[status]}</span>
          </li>
        ),
      )}
      {stats.beyondCode > 0 && (
        <li title="Not in the code" className="flex items-center gap-1.5 text-sm">
          <NotebookPen className="h-3.5 w-3.5 text-app-text-muted" aria-hidden />
          <span className="font-semibold text-app-text">{stats.beyondCode}</span>
          <span className="text-app-text-muted">Not in the code</span>
        </li>
      )}
    </ul>
  );
}
