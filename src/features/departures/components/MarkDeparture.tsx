import { useState } from "react";
import { UserMinus } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import type { MemberMatch } from "../../../services/offboardingTypes";

type Props = {
  members: MemberMatch[];
  busy: boolean;
  onMark: (memberId: string, lastDay: string) => void;
};

/** Picks a member and their last day to mark them as leaving. */
export function MarkDeparture({ members, busy, onMark }: Props) {
  const [memberId, setMemberId] = useState("");
  const [lastDay, setLastDay] = useState("");

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onMark(memberId, lastDay);
        setMemberId("");
        setLastDay("");
      }}
    >
      <Select
        aria-label="Member"
        value={memberId}
        onChange={(e) => setMemberId(e.target.value)}
        className="min-w-56"
      >
        <option value="">Who is leaving?</option>
        {members.map((m) => (
          <option key={m.member} value={m.member}>
            {m.displayName}
          </option>
        ))}
      </Select>
      <Input
        type="date"
        aria-label="Last day"
        value={lastDay}
        onChange={(e) => setLastDay(e.target.value)}
      />
      <Button
        type="submit"
        disabled={busy || !memberId || !lastDay}
        icon={<UserMinus className="h-4 w-4" aria-hidden />}
      >
        Mark as leaving
      </Button>
    </form>
  );
}
