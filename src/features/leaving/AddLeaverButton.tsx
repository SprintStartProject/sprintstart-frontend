import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { MEMBERS, TODAY } from "./data";
import { leavingStore, useLeaving } from "./store";

/** Floating button that opens a searchable list of members to mark as leaving, with a date. */
export function AddLeaverButton() {
  const leaving = useLeaving();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [date, setDate] = useState("");

  const candidates = useMemo(() => {
    const taken = new Set(leaving.map((l) => l.id));
    const q = query.trim().toLowerCase();
    return MEMBERS.filter(
      (m) => !taken.has(m.id) && (m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)),
    );
  }, [leaving, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setPicked(null);
    setDate("");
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
              <li className="px-3 py-2 text-sm text-app-text-muted">Nobody found</li>
            )}
          </ul>
          <label className="mt-3 block text-xs text-app-text-muted">
            Last day
            <Input type="date" min={TODAY} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={close}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!picked || !date}
              onClick={() => {
                if (picked && date) leavingStore.add(picked, date);
                close();
              }}
            >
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
