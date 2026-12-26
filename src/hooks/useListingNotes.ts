"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "kpss-radar:notes-v1";

type NotesMap = Record<string, string>;
type Listener = () => void;

const EMPTY_NOTES: NotesMap = {};
const listeners = new Set<Listener>();
let cachedRaw: string | null = null;
let cachedNotes: NotesMap = EMPTY_NOTES;

function getSnapshot(): NotesMap {
  if (typeof window === "undefined") return EMPTY_NOTES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      const parsed = raw ? JSON.parse(raw) : EMPTY_NOTES;
      cachedNotes =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? (parsed as NotesMap)
          : EMPTY_NOTES;
    }
    return cachedNotes;
  } catch {
    return EMPTY_NOTES;
  }
}

function getServerSnapshot(): NotesMap {
  return EMPTY_NOTES;
}

function subscribe(onStoreChange: Listener) {
  listeners.add(onStoreChange);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      onStoreChange();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(onStoreChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function writeNotes(next: NotesMap) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedNotes = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors
    }
  }

  listeners.forEach((listener) => listener());
}

export function useListingNotes() {
  const notes = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const setNote = useCallback((listingId: string, text: string) => {
    const current = getSnapshot();
    const next: NotesMap = { ...current };
    if (text.trim().length === 0) {
      delete next[listingId];
    } else {
      next[listingId] = text;
    }
    writeNotes(next);
  }, []);

  return { notes, setNote };
}
