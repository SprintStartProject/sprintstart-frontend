import type { KnowledgeStats } from "../knowledgeStats";

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ARCS = [
  { key: "sure", stroke: "stroke-app-success-solid" },
  { key: "thinkSo", stroke: "stroke-app-warning-solid" },
  { key: "guess", stroke: "stroke-app-danger-solid" },
] as const;

/** A ring filled by the lines answered, each arc coloured by how sure the leaver was. */
export function KnowledgeRing({ stats }: { stats: KnowledgeStats }) {
  const length = (n: number) => (stats.total === 0 ? 0 : (n / stats.total) * CIRCUMFERENCE);
  const lengths = ARCS.map(({ key }) => length(stats[key]));
  const arcs = ARCS.map(({ key, stroke }, index) => ({
    key,
    stroke,
    length: lengths[index],
    start: lengths.slice(0, index).reduce((sum, n) => sum + n, 0),
  }));

  return (
    <div
      role="img"
      aria-label={`${stats.answered} of ${stats.total} lines answered`}
      className="relative h-28 w-28 shrink-0"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="9"
          className="stroke-app-border"
        />
        {arcs
          .filter((arc) => arc.length > 0)
          .map((arc) => (
            <circle
              key={arc.key}
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="9"
              className={arc.stroke}
              strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
              strokeDashoffset={-arc.start}
            />
          ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
        <span className="text-2xl font-bold text-app-text">
          {stats.total === 0 ? "–" : stats.answered}
        </span>
        {stats.total > 0 && <span className="text-xs text-app-text-muted">of {stats.total}</span>}
      </div>
    </div>
  );
}
