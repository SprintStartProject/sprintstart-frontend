import { Button } from "../../components/ui/Button";
import type { ExternalContact } from "../../services/teamMapTypes";

function describe(contact: ExternalContact): string {
  const about = [contact.person, contact.topic].filter(Boolean).join(" · ");
  if (contact.links.length === 0) return about;
  return `${about} — known by ${contact.links.map((l) => l.memberName).join(", ")}`;
}

export function ContactList({
  contacts,
  loading,
  busy,
  onEdit,
  onRemove,
}: {
  contacts: ExternalContact[];
  loading: boolean;
  busy: boolean;
  onEdit: (contact: ExternalContact) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <ul className="divide-y divide-app-border">
      {contacts.map((c) => (
        <li key={c.id} className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-app-text">{c.name}</p>
            <p className="truncate text-xs text-app-text-muted">{describe(c)}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button size="sm" variant="ghost" onClick={() => onEdit(c)}>
              Edit
            </Button>
            <Button size="sm" variant="dangerGhost" disabled={busy} onClick={() => onRemove(c.id)}>
              Remove
            </Button>
          </div>
        </li>
      ))}
      {!loading && contacts.length === 0 && (
        <li className="py-2 text-sm text-app-text-muted">No external contacts yet.</li>
      )}
    </ul>
  );
}
