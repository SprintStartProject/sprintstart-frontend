import { useState } from "react";
import { AlertDialog } from "../../components/ui/AlertDialog";
import type { Departure } from "../../services/departureService";

/** Asks before a marking is removed and says why it failed if it did. */
export function RemoveMarkingDialog({
  departure,
  onRemove,
  onClose,
}: {
  departure: Departure;
  onRemove: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | undefined>(undefined);

  const confirm = async () => {
    setBusy(true);
    setFailure(undefined);
    try {
      await onRemove(departure.id);
      onClose();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "The marking could not be removed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog
      isOpen
      title="Remove marking?"
      description={`${departure.displayName} will no longer be listed as leaving. This is only possible before the interview has been started.`}
      confirmLabel="Remove"
      variant="danger"
      isLoading={busy}
      errorMessage={failure}
      onClose={onClose}
      onConfirm={() => void confirm()}
    />
  );
}
