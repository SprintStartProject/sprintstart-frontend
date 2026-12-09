import { Check } from "lucide-react";
import { STEPS } from "./data";

/** Four-step progress of one departure; `step` is the index of the current step. */
export function StepBar({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="Offboarding progress">
      {STEPS.map((label, i) => {
        const done = i < step || step === STEPS.length - 1;
        const current = i === step && !done;
        return (
          <li key={label} className="flex flex-1 flex-col gap-1.5">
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
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
