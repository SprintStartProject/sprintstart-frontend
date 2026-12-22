import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import type { TeamMapNode } from "../../services/teamMapTypes";
import { LeaverForm } from "./LeaverForm";

/** Floating button that opens a searchable list of members to mark as leaving, with a date. */
export function AddLeaverButton({
  members,
  membersFailed,
  onMark,
}: {
  /** The members who are not marked yet. */
  members: TeamMapNode[];
  membersFailed: boolean;
  onMark: (memberId: string, lastDay: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed right-24 bottom-6 z-30 flex flex-col items-end gap-3">
      {open && (
        <LeaverForm
          members={members}
          membersFailed={membersFailed}
          onMark={onMark}
          onClose={() => setOpen(false)}
        />
      )}
      <Button
        size="lg"
        aria-expanded={open}
        icon={<Plus className="h-5 w-5" aria-hidden />}
        onClick={() => setOpen(!open)}
      >
        Someone is leaving
      </Button>
    </div>
  );
}
