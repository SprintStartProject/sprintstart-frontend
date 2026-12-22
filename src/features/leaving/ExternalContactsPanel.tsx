import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import type { ExternalContact, ExternalContactInput } from "../../services/teamMapTypes";
import { useExternalContacts } from "./useExternalContacts";

interface Person {
  id: string;
  name: string;
}

const STRENGTHS = [
  { value: 1, label: "Acquainted" },
  { value: 2, label: "Regular contact" },
  { value: 3, label: "The one to ask" },
] as const;

const emptyDraft = (): ExternalContactInput => ({ name: "", person: null, topic: null, links: [] });

/** Where a manager enters the companies and people outside the team, and which members know them. */
export function ExternalContactsPanel({ projectId, members }: { projectId: string; members: Person[] }) {
  const { contacts, create, update, remove } = useExternalContacts(projectId);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<ExternalContactInput>(emptyDraft());
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const open = (contact?: ExternalContact) => {
    setFailed(false);
    setDraft(
      contact
        ? {
            name: contact.name,
            person: contact.person,
            topic: contact.topic,
            links: contact.links.map((l) => ({ memberId: l.memberId, strength: l.strength })),
          }
        : emptyDraft(),
    );
    setEditing(contact?.id ?? "new");
  };

  const run = async (action: () => Promise<void>, done: () => void) => {
    setBusy(true);
    setFailed(false);
    try {
      await action();
      done();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(
      () => (editing === "new" || editing === null ? create(draft) : update(editing, draft)),
      () => setEditing(null),
    );

  const toggle = (memberId: string, on: boolean) =>
    setDraft((d) => ({
      ...d,
      links: on ? [...d.links, { memberId, strength: 2 }] : d.links.filter((l) => l.memberId !== memberId),
    }));
  const setStrength = (memberId: string, strength: number) =>
    setDraft((d) => ({ ...d, links: d.links.map((l) => (l.memberId === memberId ? { ...l, strength } : l)) }));

  return (
    <section aria-label="External contacts" className="mt-4 border-t border-app-border pt-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-app-text">External contacts</h3>
          <p className="text-xs text-app-text-muted">
            Companies and people outside the team, and who on the team knows them.
          </p>
        </div>
        {editing === null && (
          <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" aria-hidden />} onClick={() => open()}>
            Add contact
          </Button>
        )}
      </div>

      {contacts.error && <p className="text-sm text-app-danger-text" role="alert">The contacts could not be loaded.</p>}

      {editing === null && (
        <ul className="divide-y divide-app-border">
          {(contacts.data ?? []).map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-app-text">{c.name}</p>
                <p className="truncate text-xs text-app-text-muted">
                  {[c.person, c.topic].filter(Boolean).join(" · ")}
                  {c.links.length > 0 && " — known by " + c.links.map((l) => l.memberName).join(", ")}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button size="sm" variant="ghost" onClick={() => open(c)}>Edit</Button>
                <Button
                  size="sm"
                  variant="dangerGhost"
                  disabled={busy}
                  onClick={() => run(() => remove(c.id), () => undefined)}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
          {!contacts.loading && (contacts.data ?? []).length === 0 && (
            <li className="py-2 text-sm text-app-text-muted">No external contacts yet.</li>
          )}
        </ul>
      )}

      {editing !== null && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs text-app-text-muted">
              Company or name
              <Input
                autoFocus
                required
                maxLength={120}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <label className="block text-xs text-app-text-muted">
              Contact person (optional)
              <Input
                maxLength={120}
                value={draft.person ?? ""}
                onChange={(e) => setDraft({ ...draft, person: e.target.value })}
              />
            </label>
            <label className="block text-xs text-app-text-muted">
              Topic (optional)
              <Input
                maxLength={120}
                value={draft.topic ?? ""}
                onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
              />
            </label>
          </div>
          <fieldset>
            <legend className="mb-1 text-xs text-app-text-muted">Known by</legend>
            <ul className="grid gap-1 sm:grid-cols-2">
              {members.map((m) => {
                const link = draft.links.find((l) => l.memberId === m.id);
                return (
                  <li key={m.id} className="flex items-center justify-between gap-2 text-sm text-app-text">
                    <label className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={link !== undefined}
                        onChange={(e) => toggle(m.id, e.target.checked)}
                      />
                      <span className="truncate">{m.name}</span>
                    </label>
                    {link && (
                      <select
                        aria-label={"How well " + m.name + " knows the contact"}
                        value={link.strength}
                        onChange={(e) => setStrength(m.id, Number(e.target.value))}
                        className="rounded-md border border-app-border bg-app-surface px-2 py-1 text-xs"
                      >
                        {STRENGTHS.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    )}
                  </li>
                );
              })}
            </ul>
          </fieldset>
          {failed && (
            <p className="text-sm text-app-danger-text" role="alert">
              The contact could not be saved.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy || draft.name.trim() === ""}>
              Save
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
