"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { KpssListing } from "@/data/mockListings";

const STORAGE_KEY = "kpss-radar:doc-checklists-v1";

export interface ChecklistItem {
  id: string;
  label: string;
  custom?: boolean;
}

interface StoredListingChecklist {
  checkedIds: string[];
  customItems: ChecklistItem[];
}

type ChecklistMap = Record<string, StoredListingChecklist>;
type Listener = () => void;

const EMPTY_MAP: ChecklistMap = {};
const listeners = new Set<Listener>();
let cachedRaw: string | null = null;
let cachedMap: ChecklistMap = EMPTY_MAP;

function getSnapshot(): ChecklistMap {
  if (typeof window === "undefined") return EMPTY_MAP;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      const parsed = raw ? JSON.parse(raw) : EMPTY_MAP;
      cachedMap =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? (parsed as ChecklistMap)
          : EMPTY_MAP;
    }
    return cachedMap;
  } catch {
    return EMPTY_MAP;
  }
}

function getServerSnapshot(): ChecklistMap {
  return EMPTY_MAP;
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

function writeMap(next: ChecklistMap) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedMap = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors
    }
  }

  listeners.forEach((listener) => listener());
}

/**
 * Generates sensible default Turkish KPSS documents tailored to a given listing.
 */
export function buildDefaultDocuments(listing: KpssListing): ChecklistItem[] {
  const combined = `${listing.position} ${listing.departmentDetail} ${listing.eligibilityNote} ${listing.requirements.join(" ")}`.toLocaleLowerCase(
    "tr-TR"
  );

  const items: ChecklistItem[] = [
    {
      id: "doc-kpss",
      label: `KPSS Sonuç Belgesi (${listing.kpssScoreType})`,
    },
    {
      id: "doc-diploma",
      label: `Diploma / e-Devlet Mezuniyet Belgesi (${listing.educationLevel})`,
    },
    {
      id: "doc-kimlik",
      label: "T.C. Kimlik Kartı ve Vesikalık Fotoğraf",
    },
    {
      id: "doc-edevlet",
      label: "Adli Sicil ve Askerlik Durum Belgesi (e-Devlet)",
    },
  ];

  if (combined.includes("yds") || combined.includes("dil belgesi")) {
    items.push({
      id: "doc-yds",
      label: "YDS / Eşdeğer Yabancı Dil Sonuç Belgesi",
    });
  }
  if (
    combined.includes("sürücü") ||
    combined.includes("şoför") ||
    combined.includes("src")
  ) {
    items.push({
      id: "doc-ehliyet",
      label: "Sürücü Belgesi, SRC ve Psikoteknik Belgesi",
    });
  }
  if (combined.includes("güvenlik") || combined.includes("5188")) {
    items.push({
      id: "doc-guvenlik",
      label: "Özel Güvenlik Görevlisi Kimlik Kartı",
    });
  }
  if (combined.includes("klavye") || combined.includes("sertifika")) {
    items.push({
      id: "doc-sertifika",
      label: "Bilgisayar İşletmenliği / İlgili Sertifika",
    });
  }
  if (
    combined.includes("sağlık kurulu") ||
    combined.includes("orman") ||
    combined.includes("demiryolu")
  ) {
    items.push({
      id: "doc-saglik",
      label: "Sağlık Kurulu Raporu",
    });
  }

  return items;
}

export function useDocumentChecklist(listing: KpssListing | null) {
  const allChecklists = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const listingId = listing?.id ?? "";

  const defaultItems = useMemo(
    () => (listing ? buildDefaultDocuments(listing) : []),
    [listing]
  );

  const entry = listingId ? allChecklists[listingId] : undefined;

  const items = useMemo(() => {
    const custom = Array.isArray(entry?.customItems) ? entry.customItems : [];
    return [...defaultItems, ...custom];
  }, [defaultItems, entry]);

  const checkedSet = useMemo(
    () => new Set(Array.isArray(entry?.checkedIds) ? entry.checkedIds : []),
    [entry]
  );

  const toggleItem = useCallback(
    (itemId: string) => {
      if (!listingId) return;
      const currentMap = getSnapshot();
      const prev = currentMap[listingId] ?? {
        checkedIds: [],
        customItems: [],
      };
      const exists = prev.checkedIds.includes(itemId);
      const nextChecked = exists
        ? prev.checkedIds.filter((id) => id !== itemId)
        : [...prev.checkedIds, itemId];

      writeMap({
        ...currentMap,
        [listingId]: {
          ...prev,
          checkedIds: nextChecked,
        },
      });
    },
    [listingId]
  );

  const addCustomItem = useCallback(
    (label: string) => {
      const cleaned = label.trim();
      if (!listingId || !cleaned) return;
      const currentMap = getSnapshot();
      const prev = currentMap[listingId] ?? {
        checkedIds: [],
        customItems: [],
      };
      const newItem: ChecklistItem = {
        id: `custom-${Date.now().toString(36)}`,
        label: cleaned,
        custom: true,
      };
      writeMap({
        ...currentMap,
        [listingId]: {
          ...prev,
          customItems: [...prev.customItems, newItem],
        },
      });
    },
    [listingId]
  );

  const removeCustomItem = useCallback(
    (itemId: string) => {
      if (!listingId) return;
      const currentMap = getSnapshot();
      const prev = currentMap[listingId];
      if (!prev) return;
      writeMap({
        ...currentMap,
        [listingId]: {
          checkedIds: prev.checkedIds.filter((id) => id !== itemId),
          customItems: prev.customItems.filter((item) => item.id !== itemId),
        },
      });
    },
    [listingId]
  );

  const completedCount = useMemo(
    () => items.filter((item) => checkedSet.has(item.id)).length,
    [items, checkedSet]
  );

  return {
    items,
    checkedSet,
    completedCount,
    toggleItem,
    addCustomItem,
    removeCustomItem,
  };
}
