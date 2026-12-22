import { Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { ContactForm } from "./ContactForm";
import { ContactList } from "./ContactList";
import type { Person } from "./KnownByFields";
import { useContactEditor } from "./useContactEditor";
import { useExternalContacts } from "./useExternalContacts";

/** Where a manager enters the companies and people outside the team, and which members know them. */
export function ExternalContactsPanel({
  projectId,
  members,
}: {
  projectId: string;
  members: Person[];
}) {
  const { contacts, create, update, remove } = useExternalContacts(projectId);
  const { editing, failed, busy, run, open, close } = useContactEditor();

  return (
    <section aria-label="External contacts" className="mt-4 border-t border-app-border pt-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-app-text">External contacts</h3>
          <p className="text-xs text-app-text-muted">
            Companies and people outside the team, and who on the team knows them.
          </p>
        </div>
        {!editing && (
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus className="h-4 w-4" aria-hidden />}
            onClick={() => open()}
          >
            Add contact
          </Button>
        )}
      </div>

      {contacts.error && (
        <p className="text-sm text-app-danger-text" role="alert">
          The contacts could not be loaded.
        </p>
      )}

      {editing ? (
        <ContactForm
          initial={editing.initial}
          members={members}
          busy={busy}
          failed={failed}
          onSave={(draft) =>
            void run(() => (editing.id ? update(editing.id, draft) : create(draft)))
          }
          onCancel={close}
        />
      ) : (
        <ContactList
          contacts={contacts.data ?? []}
          loading={contacts.loading}
          busy={busy}
          onEdit={open}
          onRemove={(id) => void run(() => remove(id))}
        />
      )}
    </section>
  );
}
