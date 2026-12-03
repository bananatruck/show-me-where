import { useEffect, useState } from "react";
import { runSample, type SampleOutcome } from "../sampleRun";

/** The sample run, checked once through the real pipeline when the page opens. */
export function useSample(): SampleOutcome | null {
  const [outcome, setOutcome] = useState<SampleOutcome | null>(null);
  useEffect(() => {
    let live = true;
    void runSample().then((o) => {
      if (live) setOutcome(o);
    });
    return () => {
      live = false;
    };
  }, []);
  return outcome;
}

/** True when the reader asks for less motion; follows changes to the setting. */
export function useReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => typeof window.matchMedia === "function" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const list = window.matchMedia(query);
    const update = () => setReduced(list.matches);
    list.addEventListener?.("change", update);
    return () => list.removeEventListener?.("change", update);
  }, []);
  return reduced;
}
