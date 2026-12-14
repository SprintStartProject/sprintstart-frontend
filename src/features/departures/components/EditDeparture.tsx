import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import type { Departure, DepartureStep } from "../../../services/departureService";
import { DEPARTURE_STEPS } from "../departureSteps";

type Props = {
  departure: Departure;
  busy: boolean;
  failed: boolean;
  onSave: (lastDay: string, step: DepartureStep) => void;
};

/** Changes how far a departure has come and the day the person leaves. */
export function EditDeparture({ departure, busy, failed, onSave }: Props) {
  const [step, setStep] = useState(departure.step);
  const [lastDay, setLastDay] = useState(departure.lastDay);
  const unchanged = step === departure.step && lastDay === departure.lastDay;

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(lastDay, step);
      }}
    >
      <Select
        aria-label={`Step of ${departure.displayName}`}
        value={step}
        onChange={(e) => setStep(e.target.value as DepartureStep)}
      >
        {Object.entries(DEPARTURE_STEPS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <Input
        type="date"
        aria-label={`Last day of ${departure.displayName}`}
        value={lastDay}
        onChange={(e) => setLastDay(e.target.value)}
      />
      <Button
        type="submit"
        variant="secondary"
        disabled={busy || unchanged || !lastDay}
        icon={<Check className="h-4 w-4" aria-hidden />}
      >
        Save
      </Button>
      {failed && (
        <p role="alert" className="text-sm text-red-500">
          The change could not be saved.
        </p>
      )}
    </form>
  );
}
