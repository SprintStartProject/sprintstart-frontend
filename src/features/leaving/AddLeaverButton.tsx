import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import type { TeamMapNode } from "../../services/teamMapTypes";

/** Floating button that opens a searchable list of members to mark as leaving, with a date. */
export function AddLeaverButton({
  members,
  membersFailed,
  onMark,
}: {
  /** The members who are not marked yet. */
  members: TeamMapNode[];
  membersFailed: boolean;
  onMark: (memberId: string, lastDay: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  // `sv-SE` writes a date as yyyy-MM-dd in local time, which is what a date input expects.
  const today = new Date().toLocaleDateString("sv-SE");
  const q = query.trim().toLowerCase();
  const candidates = members.filter(
    (m) => m.name.toLowerCase().includes(q) || (m.role ?? "").toLowerCase().includes(q),
  );

  const close = () => {
    setOpen(false);
    setQuery("");
    setPicked(null);
    setDate("");
    setFailure(null);
  };

  const submit = async () => {
    if (!picked || !date) return;
    setBusy(true);
    setFailure(null);
    try {
      await onMark(picked, date);
      close();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "The member could not be marked.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed right-24 bottom-6 z-30 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="Mark someone as leaving"
          className="w-80 rounded-2xl border border-app-border bg-app-surface p-4 shadow-xl"
        >
          <Input
            autoFocus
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
                  onClick={() => setPicked(m.id)}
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
          <label className="mt-3 block text-xs text-app-text-muted">
            Last day
            <Input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {failure && (
            <p className="mt-2 text-sm text-app-danger-text" role="alert">{failure}</p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={close}>
              Cancel
            </Button>
            <Button size="sm" disabled={busy || !picked || !date} onClick={() => void submit()}>
              Mark as leaving
            </Button>
          </div>
        </div>
      )}
      <Button
        size="lg"
        aria-expanded={open}
        icon={<Plus className="h-5 w-5" aria-hidden />}
        onClick={() => (open ? close() : setOpen(true))}
      >
        Someone is leaving
      </Button>
    </div>
  );
}
