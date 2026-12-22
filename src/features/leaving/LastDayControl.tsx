import { useState } from "react";
import { Pencil } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import type { Departure } from "../../services/departureService";
import { formatDate, formatDaysLeft } from "./format";
import { useFocusOnMount } from "./useFocusOnMount";

function LastDayForm({
  departure,
  busy,
  onSave,
  onCancel,
}: {
  departure: Departure;
  busy: boolean;
  onSave: (lastDay: string) => void;
  onCancel: () => void;
}) {
  const [lastDay, setLastDay] = useState(departure.lastDay);
  const field = useFocusOnMount<HTMLInputElement>();
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(lastDay);
      }}
    >
      <Input
        ref={field}
        required
        type="date"
        aria-label={`Last day of ${departure.displayName}`}
        value={lastDay}
        onChange={(e) => setLastDay(e.target.value)}
      />
      <Button type="submit" size="sm" disabled={busy || lastDay === ""}>
        Save
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
    </form>
  );
}

/** The last day as a badge, which the pencil turns into a date field. */
export function LastDayControl({
  departure,
  busy,
  onChange,
}: {
  departure: Departure;
  busy: boolean;
  /** Resolves to whether the date was stored; the field stays open if not. */
  onChange: (lastDay: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <LastDayForm
        departure={departure}
        busy={busy}
        onSave={(lastDay) => void onChange(lastDay).then((stored) => setEditing(!stored))}
        onCancel={() => setEditing(false)}
      />
    );
  }
  return (
    <div className="flex items-center gap-1">
      <Badge variant={departure.daysLeft <= 30 ? "warning" : "neutral"}>
        {formatDate(departure.lastDay)} · {formatDaysLeft(departure.daysLeft)}
      </Badge>
      <button
        type="button"
        aria-label={`Change the last day of ${departure.displayName}`}
        onClick={() => setEditing(true)}
        className="rounded-full p-1 text-app-text-muted hover:bg-app-surface-muted hover:text-app-brand-text"
      >
        <Pencil className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
