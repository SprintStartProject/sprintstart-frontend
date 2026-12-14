import { NotebookPen } from "lucide-react";
import type { KnowledgeLine } from "../../../services/departureService";
import { placeLabel } from "../../interview";
import { STATUS_FILL, STATUS_LABEL, statusOf } from "../lineStatus";

function Heading({ line }: { line: KnowledgeLine }) {
  if (line.place === null) {
    return (
      <span className="flex items-center gap-1.5 text-app-text-muted">
        <NotebookPen className="h-3.5 w-3.5" aria-hidden />
        {line.question}
      </span>
    );
  }
  const label = placeLabel(line.place);
  return line.link ? (
    <a
      href={line.link}
      target="_blank"
      rel="noopener noreferrer"
      title={line.place}
      className="font-medium text-app-brand-text underline-offset-2 hover:underline"
    >
      {label}
    </a>
  ) : (
    <span className="font-medium text-app-text" title={line.place}>
      {label}
    </span>
  );
}

function Row({ line }: { line: KnowledgeLine }) {
  const status = statusOf(line);
  return (
    <li className="flex gap-3 rounded-xl border border-app-border p-3 text-sm">
      <span
        title={STATUS_LABEL[status]}
        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_FILL[status]}`}
      />
      <span className="sr-only">{STATUS_LABEL[status]}</span>
      <div className="min-w-0 flex-1 space-y-1">
        <Heading line={line} />
        {line.answer === null && line.excerpt && (
          <code className="block truncate text-xs text-app-text-muted">{line.excerpt}</code>
        )}
        {line.answer !== null && <p className="text-app-text">{line.answer}</p>}
      </div>
    </li>
  );
}

/** The lines of a leaver's interview, each with its answer or, while open, the code it is about. */
export function LineList({ lines }: { lines: KnowledgeLine[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {lines.map((line, index) => (
        <Row key={`${line.place}-${index}`} line={line} />
      ))}
    </ul>
  );
}
