import { Check } from "lucide-react";
import type { DepartureStep } from "../../services/teamMapTypes";
import { STEP_LABELS, STEP_ORDER } from "./format";

/** Four-step progress of one departure. */
export function StepBar({ step }: { step: DepartureStep }) {
  const index = STEP_ORDER.indexOf(step);
  return (
    <ol className="flex items-center gap-1.5" aria-label="Offboarding progress">
      {STEP_ORDER.map((s, i) => {
        const done = i < index || step === "COMPLETE";
        const current = i === index && !done;
        return (
          <li key={s} className="flex flex-1 flex-col gap-1.5">
            <span
              className={`h-1.5 rounded-full ${
                done ? "bg-app-brand" : current ? "bg-app-brand/40" : "bg-app-border"
              }`}
            />
            <span
              className={`flex items-center gap-1 truncate text-[11px] ${
                current ? "font-semibold text-app-text" : "text-app-text-muted"
              }`}
            >
              {done && <Check className="h-3 w-3 text-app-brand-text" aria-hidden />}
              {STEP_LABELS[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
