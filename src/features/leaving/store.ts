import { useSyncExternalStore } from "react";
import { INITIAL_LEAVING, type Leaver } from "./data";

let state: readonly Leaver[] = INITIAL_LEAVING;
const listeners = new Set<() => void>();

function set(next: readonly Leaver[]): void {
  state = next;
  listeners.forEach((l) => l());
}

export const leavingStore = {
  add: (id: string, exit: string) => set([...state, { id, exit, step: 0 }]),
  advance: (id: string) =>
    set(state.map((l) => (l.id === id ? { ...l, step: Math.min(l.step + 1, 3) } : l))),
  remove: (id: string) => set(state.filter((l) => l.id !== id)),
};

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Everybody marked as leaving (demo data, kept in memory). */
export function useLeaving(): readonly Leaver[] {
  return useSyncExternalStore(subscribe, () => state);
}
