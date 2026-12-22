import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { Input } from "../../components/ui/Input";
import type { ExternalContactInput } from "../../services/teamMapTypes";
import { KnownByFields, type Person } from "./KnownByFields";
import { useFocusOnMount } from "./useFocusOnMount";

type Draft = ExternalContactInput;

function TextFields({ draft, onChange }: { draft: Draft; onChange: (draft: Draft) => void }) {
  const first = useFocusOnMount<HTMLInputElement>();
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label="Company or name">
        <Input
          ref={first}
          required
          maxLength={120}
          value={draft.name}
          onChange={(e) => onChange({ ...draft, name: e.target.value })}
        />
      </Field>
      <Field label="Contact person (optional)">
        <Input
          maxLength={120}
          value={draft.person ?? ""}
          onChange={(e) => onChange({ ...draft, person: e.target.value })}
        />
      </Field>
      <Field label="Topic (optional)">
        <Input
          maxLength={120}
          value={draft.topic ?? ""}
          onChange={(e) => onChange({ ...draft, topic: e.target.value })}
        />
      </Field>
    </div>
  );
}

export function ContactForm({
  initial,
  members,
  busy,
  failed,
  onSave,
  onCancel,
}: {
  initial: Draft;
  members: Person[];
  busy: boolean;
  failed: boolean;
  onSave: (draft: Draft) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
      }}
    >
      <TextFields draft={draft} onChange={setDraft} />
      <KnownByFields
        members={members}
        links={draft.links}
        onChange={(links) => setDraft({ ...draft, links })}
      />
      {failed && (
        <p className="text-sm text-app-danger-text" role="alert">
          The contact could not be saved.
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={busy || draft.name.trim() === ""}>
          Save
        </Button>
      </div>
    </form>
  );
}
