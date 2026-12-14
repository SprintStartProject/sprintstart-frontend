import { useState } from "react";
import { UserMinus } from "lucide-react";
import { UserAvatar } from "../../../components/common/UserAvatar";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import type { MemberMatch } from "../../../services/offboardingTypes";

type Props = {
  members: MemberMatch[];
  busy: boolean;
  onMark: (memberId: string, lastDay: string) => void;
};

/** The members who are not leaving as faces to pick from; the one picked gets a last day and is marked. */
export function LeaverPicker({ members, busy, onMark }: Props) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [lastDay, setLastDay] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (chosen === null) return;
        onMark(chosen, lastDay);
        setChosen(null);
        setLastDay("");
      }}
    >
      <ul className="flex flex-wrap gap-2" aria-label="Who is leaving?">
        {members.map((m) => (
          <li key={m.member}>
            <button
              type="button"
              aria-pressed={chosen === m.member}
              onClick={() => setChosen(chosen === m.member ? null : m.member)}
              className={`flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm ${
                chosen === m.member
                  ? "border-app-brand bg-app-brand-soft text-app-text"
                  : "border-app-border bg-app-surface text-app-text-muted hover:bg-app-surface-hover"
              }`}
            >
              <UserAvatar seed={m.member} fallbackName={m.displayName} size={28} />
              {m.displayName}
            </button>
          </li>
        ))}
      </ul>
      {chosen !== null && (
        <div className="flex flex-wrap items-end gap-3">
          <Input
            type="date"
            aria-label="Last day"
            value={lastDay}
            onChange={(e) => setLastDay(e.target.value)}
          />
          <Button
            type="submit"
            disabled={busy || !lastDay}
            icon={<UserMinus className="h-4 w-4" aria-hidden />}
          >
            Mark as leaving
          </Button>
        </div>
      )}
    </form>
  );
}
