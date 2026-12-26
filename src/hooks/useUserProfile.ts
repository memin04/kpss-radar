"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_USER_PROFILE,
  type UserProfile,
  type WorkPreference,
} from "@/lib/eligibility";
import type { EducationLevel } from "@/data/mockListings";

const STORAGE_KEY = "kpss-radar:profile-v1";
const VALID_LEVELS: EducationLevel[] = ["Ortaöğretim", "Önlisans", "Lisans"];
const VALID_PREFS: WorkPreference[] = [
  "all",
  "desk_admin",
  "technical",
  "field_security",
];

type Listener = () => void;

const listeners = new Set<Listener>();
let cachedRaw: string | null = null;
let cachedProfile: UserProfile = DEFAULT_USER_PROFILE;

function parseProfile(raw: string | null): UserProfile {
  if (!raw) return DEFAULT_USER_PROFILE;
  try {
    const data = JSON.parse(raw) as Partial<UserProfile>;
    const educationLevel = VALID_LEVELS.includes(
      data.educationLevel as EducationLevel
    )
      ? (data.educationLevel as EducationLevel)
      : DEFAULT_USER_PROFILE.educationLevel;

    const preferredCities = Array.isArray(data.preferredCities)
      ? data.preferredCities.filter(
          (city): city is string => typeof city === "string" && city.length > 0
        )
      : [];

    const workPreference = VALID_PREFS.includes(
      data.workPreference as WorkPreference
    )
      ? (data.workPreference as WorkPreference)
      : DEFAULT_USER_PROFILE.workPreference;

    return {
      educationLevel,
      preferredCities,
      workPreference,
    };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

function getSnapshot(): UserProfile {
  if (typeof window === "undefined") {
    return DEFAULT_USER_PROFILE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedProfile = parseProfile(raw);
    }
    return cachedProfile;
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

function getServerSnapshot(): UserProfile {
  return DEFAULT_USER_PROFILE;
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

function writeProfile(next: UserProfile) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedProfile = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage errors gracefully
    }
  }

  listeners.forEach((listener) => listener());
}

export function useUserProfile() {
  const profile = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const saveProfile = useCallback((next: UserProfile) => {
    writeProfile(next);
  }, []);

  const resetProfile = useCallback(() => {
    writeProfile(DEFAULT_USER_PROFILE);
  }, []);

  return { profile, saveProfile, resetProfile };
}
