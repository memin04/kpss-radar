"use client";

import { useCallback, useSyncExternalStore } from "react";

type Listener = () => void;

interface StoreEntry {
  raw: string | null;
  parsed: string[];
  listeners: Set<Listener>;
}

const stores = new Map<string, StoreEntry>();

function getOrCreateStore(key: string, defaultIds: string[]): StoreEntry {
  let entry = stores.get(key);
  if (!entry) {
    entry = {
      raw: null,
      parsed: defaultIds,
      listeners: new Set<Listener>(),
    };
    stores.set(key, entry);
  }
  return entry;
}

function readSnapshot(key: string, defaultIds: string[]): string[] {
  const entry = getOrCreateStore(key, defaultIds);
  if (typeof window === "undefined") {
    return defaultIds;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      if (entry.raw !== null) {
        entry.raw = null;
        entry.parsed = defaultIds;
      }
      return entry.parsed;
    }

    if (raw !== entry.raw) {
      const value = JSON.parse(raw);
      if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
        entry.raw = raw;
        entry.parsed = value;
      } else {
        entry.raw = raw;
        entry.parsed = defaultIds;
      }
    }
    return entry.parsed;
  } catch {
    return defaultIds;
  }
}

function writeStore(key: string, nextIds: string[], defaultIds: string[]) {
  const entry = getOrCreateStore(key, defaultIds);
  const serialized = JSON.stringify(nextIds);
  entry.raw = serialized;
  entry.parsed = nextIds;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(key, serialized);
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }

  entry.listeners.forEach((listener) => listener());
}

/**
 * Hydration-safe localStorage-backed ID set hook powered by useSyncExternalStore.
 */
export function useStoredIds(storageKey: string, defaultIds: string[]) {
  const subscribe = useCallback(
    (onStoreChange: Listener) => {
      const entry = getOrCreateStore(storageKey, defaultIds);
      entry.listeners.add(onStoreChange);

      const handleStorage = (event: StorageEvent) => {
        if (event.key === storageKey || event.key === null) {
          onStoreChange();
        }
      };

      if (typeof window !== "undefined") {
        window.addEventListener("storage", handleStorage);
      }

      return () => {
        entry.listeners.delete(onStoreChange);
        if (typeof window !== "undefined") {
          window.removeEventListener("storage", handleStorage);
        }
      };
    },
    [storageKey, defaultIds]
  );

  const getSnapshot = useCallback(
    () => readSnapshot(storageKey, defaultIds),
    [storageKey, defaultIds]
  );

  const getServerSnapshot = useCallback(() => defaultIds, [defaultIds]);

  const ids = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleId = useCallback(
    (id: string): boolean => {
      const current = readSnapshot(storageKey, defaultIds);
      const exists = current.includes(id);
      const next = exists
        ? current.filter((item) => item !== id)
        : [...current, id];
      writeStore(storageKey, next, defaultIds);
      return !exists;
    },
    [storageKey, defaultIds]
  );

  return { ids, toggleId };
}
