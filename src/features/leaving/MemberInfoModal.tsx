import { Network } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { formatDate, memberById } from "./data";

/** Who the person is: role, dates and a short summary of what they know. */
export function MemberInfoModal({
  id,
  exit,
  onClose,
  onShowInMap,
}: {
  id: string | null;
  exit: string | null;
  onClose: () => void;
  onShowInMap: (id: string) => void;
}) {
  const member = id ? memberById(id) : undefined;
  return (
    <Modal
      isOpen={Boolean(member)}
      title={member?.name ?? ""}
      description={member?.role}
      onClose={onClose}
      size="md"
      footer={
        <Button
          variant="secondary"
          icon={<Network className="h-4 w-4" aria-hidden />}
          onClick={() => member && onShowInMap(member.id)}
        >
          Show in team map
        </Button>
      }
    >
      {member && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-app-text-muted">Joined</dt>
              <dd className="font-medium text-app-text">{formatDate(member.entry)}</dd>
            </div>
            <div>
              <dt className="text-xs text-app-text-muted">Leaving</dt>
              <dd className="font-medium text-app-text">{exit ? formatDate(exit) : "—"}</dd>
            </div>
          </dl>
          <div>
            <p className="mb-1 text-xs text-app-text-muted">Role summary</p>
            <p className="text-sm leading-relaxed text-app-text">{member.summary}</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
