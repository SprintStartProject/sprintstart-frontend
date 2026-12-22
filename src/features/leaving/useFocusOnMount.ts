import { useEffect, useRef } from "react";

/** Moves focus to a field that appears because the user asked for it. */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
