import { useState } from "react";
import type { ExternalContact, ExternalContactInput } from "../../services/teamMapTypes";

/** The contact being edited; `id` is null for one that does not exist yet. */
interface Editing {
  id: string | null;
  initial: ExternalContactInput;
}

function editingOf(contact?: ExternalContact): Editing {
  if (!contact) return { id: null, initial: { name: "", person: null, topic: null, links: [] } };
  const { id, name, person, topic, links } = contact;
  return {
    id,
    initial: {
      name,
      person,
      topic,
      links: links.map((l) => ({ memberId: l.memberId, strength: l.strength })),
    },
  };
}

/** The open form, if any, and the state of the last change. */
export function useContactEditor() {
  const [editing, setEditing] = useState<Editing | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setFailed(false);
    try {
      await action();
      setEditing(null);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const open = (contact?: ExternalContact) => {
    setFailed(false);
    setEditing(editingOf(contact));
  };

  return { editing, failed, busy, run, open, close: () => setEditing(null) };
}
