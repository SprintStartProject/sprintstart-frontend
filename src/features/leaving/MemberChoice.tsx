import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "../../components/ui/Input";
import type { TeamMapNode } from "../../services/teamMapTypes";
import { useFocusOnMount } from "./useFocusOnMount";

const matches = (member: TeamMapNode, query: string) =>
  `${member.name}\n${member.role ?? ""}`.toLowerCase().includes(query.trim().toLowerCase());

/** A searchable list of members of which one can be picked. */
export function MemberChoice({
  members,
  membersFailed,
  picked,
  onPick,
}: {
  members: TeamMapNode[];
  membersFailed: boolean;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const field = useFocusOnMount<HTMLInputElement>();
  const candidates = members.filter((m) => matches(m, query));

  return (
    <>
      <Input
        ref={field}
        icon={<Search className="h-4 w-4" aria-hidden />}
        placeholder="Search by name or role"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search members"
      />
      <ul className="mt-3 max-h-56 space-y-1 overflow-y-auto">
        {candidates.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              aria-pressed={picked === m.id}
              onClick={() => onPick(m.id)}
              className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                picked === m.id ? "bg-app-brand-soft" : "hover:bg-app-surface-muted"
              }`}
            >
              <span className="block font-medium text-app-text">{m.name}</span>
              <span className="block text-xs text-app-text-muted">{m.role}</span>
            </button>
          </li>
        ))}
        {candidates.length === 0 && (
          <li className="px-3 py-2 text-sm text-app-text-muted">
            {membersFailed ? "The team could not be loaded." : "Nobody found"}
          </li>
        )}
      </ul>
    </>
  );
}
