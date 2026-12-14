import type { KnowledgeLine } from "../../../services/departureService";
import { placeLabel } from "../../interview";
import { STATUS_FILL, STATUS_LABEL, statusOf } from "../lineStatus";

/** One segment per line of code, in the order they were asked: coloured when answered, grey while open. */
export function LineStrip({ lines }: { lines: KnowledgeLine[] }) {
  const code = lines.filter((l) => l.place !== null);
  if (code.length === 0) return <div className="h-2.5 rounded-full bg-app-border" aria-hidden />;
  return (
    <ul className="flex gap-0.5" aria-label="Lines">
      {code.map((line, index) => {
        const status = statusOf(line);
        const name = `${placeLabel(line.place ?? "")}, ${STATUS_LABEL[status]}`;
        return (
          <li
            key={`${line.place}-${index}`}
            title={name}
            aria-label={name}
            className={`h-2.5 max-w-8 min-w-1 flex-1 rounded-sm ${STATUS_FILL[status]}`}
          />
        );
      })}
    </ul>
  );
}
