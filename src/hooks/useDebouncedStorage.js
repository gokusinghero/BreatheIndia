import { useEffect, useRef } from "react";
import { saveStored } from "../utils/security.js";

const activeCancels = new Set();
let storageResetGeneration = 0;

/**
 * Cancel all pending debounced writes and bump the synchronous reset generation
 * so the subsequent React commit after a state reset (e.g., Clear All Local Data)
 * does not re-write default values to localStorage.
 */
export function cancelAndSuppressStorageWrites() {
  storageResetGeneration += 1;
  activeCancels.forEach((cancel) => cancel());
}

/**
 * Persist a value to localStorage with a trailing debounce and unmount flush.
 * Skips the initial mount write since initial state is already loaded from storage.
 */
export function useDebouncedStorage(key, value, delayMs = 200) {
  const isFirstRender = useRef(true);
  const seenGenerationRef = useRef(storageResetGeneration);
  const latestRef = useRef({ key, value });
  const timerRef = useRef(null);
  const pendingRef = useRef(false);

  latestRef.current = { key, value };

  useEffect(() => {
    const cancelPending = () => {
      pendingRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    activeCancels.add(cancelPending);
    return () => {
      activeCancels.delete(cancelPending);
    };
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      seenGenerationRef.current = storageResetGeneration;
      return;
    }
    if (seenGenerationRef.current !== storageResetGeneration) {
      seenGenerationRef.current = storageResetGeneration;
      pendingRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    pendingRef.current = true;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      pendingRef.current = false;
      try {
        saveStored(latestRef.current.key, latestRef.current.value);
      } catch {
        // Ignore storage errors so timers never throw
      }
    }, delayMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [key, value, delayMs]);

  useEffect(() => {
    return () => {
      if (pendingRef.current) {
        pendingRef.current = false;
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        try {
          saveStored(latestRef.current.key, latestRef.current.value);
        } catch {
          // Ignore storage errors on unmount
        }
      }
    };
  }, []);
}
