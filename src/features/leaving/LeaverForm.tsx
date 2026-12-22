import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { Input } from "../../components/ui/Input";
import type { TeamMapNode } from "../../services/teamMapTypes";
import { MemberChoice } from "./MemberChoice";

/** Picks a member and a last day. It is mounted only while open, so closing it forgets the input. */
export function LeaverForm({
  members,
  membersFailed,
  onMark,
  onClose,
}: {
  members: TeamMapNode[];
  membersFailed: boolean;
  onMark: (memberId: string, lastDay: string) => Promise<void>;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  // `sv-SE` writes a date as yyyy-MM-dd in local time, which is what a date input expects.
  const today = new Date().toLocaleDateString("sv-SE");

  const submit = async () => {
    if (!picked || !date) return;
    setBusy(true);
    setFailure(null);
    try {
      await onMark(picked, date);
      onClose();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "The member could not be marked.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Mark someone as leaving"
      className="w-80 rounded-2xl border border-app-border bg-app-surface p-4 shadow-xl"
    >
      <MemberChoice
        members={members}
        membersFailed={membersFailed}
        picked={picked}
        onPick={setPicked}
      />
      <Field label="Last day" className="mt-3">
        <Input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      {failure && (
        <p className="mt-2 text-sm text-app-danger-text" role="alert">
          {failure}
        </p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" disabled={busy || !picked || !date} onClick={() => void submit()}>
          Mark as leaving
        </Button>
      </div>
    </div>
  );
}
