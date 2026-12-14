import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Departure } from "../../../services/departureService";
import { summarize } from "../knowledgeStats";
import { useDepartureKnowledge } from "../useDepartures";
import { KnowledgeLegend } from "./KnowledgeLegend";
import { KnowledgeRing } from "./KnowledgeRing";
import { LeaverHeader } from "./LeaverHeader";
import { LineList } from "./LineList";
import { LineStrip } from "./LineStrip";

/** One leaver: how much of what they know is taken, as a ring, a strip of lines and a count per colour. */
export function LeaverCard({ projectId, departure }: { projectId: string; departure: Departure }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useDepartureKnowledge(projectId, departure.id);
  const lines = data?.lines ?? [];
  const stats = summarize(lines);

  return (
    <li className="rounded-2xl border border-app-border bg-app-surface p-5">
      <LeaverHeader departure={departure} stats={stats} />
      <div className="mt-5 flex items-center gap-6">
        <KnowledgeRing stats={stats} />
        <div className="min-w-0 flex-1 space-y-3">
          <LineStrip lines={lines} />
          <KnowledgeLegend stats={stats} />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          This could not be loaded.
        </p>
      )}
      {lines.length > 0 && (
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${open ? "Hide" : "Show"} the lines of ${departure.displayName}`}
          onClick={() => setOpen(!open)}
          className="mt-4 flex w-full justify-center rounded-lg py-1 text-app-text-muted hover:bg-app-surface-hover"
        >
          <ChevronDown className={`h-4 w-4 ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
      )}
      {open && <LineList lines={lines} />}
    </li>
  );
}
