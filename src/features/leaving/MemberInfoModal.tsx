import { Network } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import type { Departure } from "../../services/departureService";
import type { TeamMapNode } from "../../services/teamMapTypes";
import { formatDate, STEP_LABELS } from "./format";

/** Who the leaving person is: role, last day, progress and how much only they know. */
export function MemberInfoModal({
  departure,
  node,
  onClose,
  onShowInMap,
}: {
  departure: Departure | null;
  node: TeamMapNode | null;
  onClose: () => void;
  onShowInMap: (id: string) => void;
}) {
  return (
    <Modal
      isOpen={departure !== null}
      title={departure?.displayName ?? ""}
      description={node?.role ?? undefined}
      onClose={onClose}
      size="md"
      footer={
        <Button
          variant="secondary"
          icon={<Network className="h-4 w-4" aria-hidden />}
          onClick={() => departure && onShowInMap(departure.memberId)}
        >
          Show in team map
        </Button>
      }
    >
      {departure && (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-app-text-muted">Last day</dt>
              <dd className="font-medium text-app-text">{formatDate(departure.lastDay)}</dd>
            </div>
            <div>
              <dt className="text-xs text-app-text-muted">Step</dt>
              <dd className="font-medium text-app-text">{STEP_LABELS[departure.step]}</dd>
            </div>
          </dl>
          {node && (
            <div>
              <p className="mb-1 text-xs text-app-text-muted">Knowledge</p>
              <p className="text-sm leading-relaxed text-app-text">
                {node.files === 0
                  ? "No traces in the connected sources yet."
                  : `Knows ${node.files} files, ${node.soleKnowerFiles} of them nobody else does.`}
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
