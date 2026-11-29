/**
 * Debounced localStorage persistence hook with initial-mount skip and deterministic
 * same-batch suppression across Clear All Data resets.
 */

import { useEffect, useRef, useState } from "react";
import { saveStored } from "../utils/storage";

const DEFAULT_DEBOUNCE_MS = 200;

interface ActiveWriteEntry {
  readonly cancel: (nextGen: number) => void;
  readonly flush: () => void;
}

let resetGeneration = 0;
const activeWriters = new Set<ActiveWriteEntry>();

/**
 * Cancel all pending debounced writes and bump the reset generation synchronously
 * across all mounted hooks so post-clear state resets do not re-populate localStorage.
 *
 * @returns Nothing.
 */
export function cancelAndSuppressStorageWrites(): void {
  resetGeneration += 1;
  activeWriters.forEach((entry) => entry.cancel(resetGeneration));
}

/**
 * Persist a value to localStorage after a debounce delay, skipping initial mount writes
 * and flushing only uncommitted non-reset changes on unmount.
 *
 * @param key - LocalStorage key under which `value` is saved.
 * @param value - Serializable state value to persist.
 * @param delay - Debounce delay in milliseconds before writing.
 * @returns Nothing.
 */
export function useDebouncedStorage<T>(key: string, value: T, delay: number = DEFAULT_DEBOUNCE_MS): void {
  const [resetTick, setResetTick] = useState(0);
  const isInitialMountRef = useRef(true);
  const prevKeyRef = useRef(key);
  const prevValueRef = useRef(value);
  const latestRef = useRef<{ key: string; value: T; dirty: boolean }>({ key, value, dirty: false });
  const observedGenRef = useRef<number>(resetGeneration);
  const handledResetTickRef = useRef<number>(resetTick);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    latestRef.current.key = key;
    latestRef.current.value = value;
  }, [key, value]);

  useEffect(() => {
    const entry: ActiveWriteEntry = {
      cancel: (nextGen: number): void => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        latestRef.current.dirty = false;
        setResetTick(nextGen);
      },
      flush: (): void => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        if (latestRef.current.dirty) {
          try {
            saveStored(latestRef.current.key, latestRef.current.value);
          } catch {
            // Ignore restricted storage environments
          }
          latestRef.current.dirty = false;
        }
      }
    };
    activeWriters.add(entry);
    return () => {
      entry.flush();
      activeWriters.delete(entry);
    };
  }, []);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      prevKeyRef.current = key;
      prevValueRef.current = value;
      observedGenRef.current = resetGeneration;
      handledResetTickRef.current = resetTick;
      return;
    }

    if (observedGenRef.current !== resetGeneration || handledResetTickRef.current !== resetTick) {
      observedGenRef.current = resetGeneration;
      handledResetTickRef.current = resetTick;
      prevKeyRef.current = key;
      prevValueRef.current = value;
      latestRef.current.dirty = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (prevKeyRef.current === key && Object.is(prevValueRef.current, value)) {
      return;
    }
    prevKeyRef.current = key;
    prevValueRef.current = value;

    latestRef.current.dirty = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      latestRef.current.dirty = false;
      timerRef.current = null;
      try {
        saveStored(key, value);
      } catch {
        // Ignore restricted storage environments
      }
    }, delay);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [key, value, delay, resetTick]);
}
