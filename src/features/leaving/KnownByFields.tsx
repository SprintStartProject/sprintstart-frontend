import type { ExternalContactInput } from "../../services/teamMapTypes";

export interface Person {
  id: string;
  name: string;
}

type Links = ExternalContactInput["links"];

const STRENGTHS = [
  { value: 1, label: "Acquainted" },
  { value: 2, label: "Regular contact" },
  { value: 3, label: "The one to ask" },
] as const;

function KnownByRow({
  member,
  strength,
  onToggle,
  onStrength,
}: {
  member: Person;
  strength: number | undefined;
  onToggle: (on: boolean) => void;
  onStrength: (strength: number) => void;
}) {
  return (
    <li className="flex items-center justify-between gap-2 text-sm text-app-text">
      <label className="flex min-w-0 items-center gap-2">
        <input
          type="checkbox"
          checked={strength !== undefined}
          onChange={(e) => onToggle(e.target.checked)}
        />
        <span className="truncate">{member.name}</span>
      </label>
      {strength !== undefined && (
        <select
          aria-label={`How well ${member.name} knows the contact`}
          value={strength}
          onChange={(e) => onStrength(Number(e.target.value))}
          className="rounded-md border border-app-border bg-app-surface px-2 py-1 text-xs"
        >
          {STRENGTHS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      )}
    </li>
  );
}

/** Which members know a contact, and how well. */
export function KnownByFields({
  members,
  links,
  onChange,
}: {
  members: Person[];
  links: Links;
  onChange: (links: Links) => void;
}) {
  const toggle = (memberId: string, on: boolean) =>
    onChange(
      on ? [...links, { memberId, strength: 2 }] : links.filter((l) => l.memberId !== memberId),
    );
  const setStrength = (memberId: string, strength: number) =>
    onChange(links.map((l) => (l.memberId === memberId ? { ...l, strength } : l)));

  return (
    <fieldset>
      <legend className="mb-1 text-xs text-app-text-muted">Known by</legend>
      <ul className="grid gap-1 sm:grid-cols-2">
        {members.map((m) => (
          <KnownByRow
            key={m.id}
            member={m}
            strength={links.find((l) => l.memberId === m.id)?.strength}
            onToggle={(on) => toggle(m.id, on)}
            onStrength={(strength) => setStrength(m.id, strength)}
          />
        ))}
      </ul>
    </fieldset>
  );
}
