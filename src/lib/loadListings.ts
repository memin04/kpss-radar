import fs from "node:fs";
import path from "node:path";
import {
  mockListings,
  REFERENCE_TODAY,
  type KpssListing,
} from "@/data/mockListings";
import { resolveListingUrl } from "@/lib/urlUtils";

export interface SourceStatus {
  name: string;
  url: string;
  status: "ok" | "error";
  fetched: number;
  error?: string;
}

export interface LoadedListingsData {
  listings: KpssListing[];
  updatedAt: string | null;
  referenceDate: string;
  isFallback: boolean;
  sources: SourceStatus[];
  newCount: number;
  sourceCounts: Record<string, number>;
  warnings: string[];
}

function isValidBaseListing(item: unknown): item is KpssListing {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.institution === "string" &&
    candidate.institution.length > 0 &&
    typeof candidate.position === "string" &&
    candidate.position.length > 0
  );
}

function normalizeListingUrls(item: KpssListing): KpssListing {
  const rawUrl = item.listingUrl || item.url || "";
  const resolved = resolveListingUrl(
    rawUrl,
    item.source,
    item.applicationChannel
  );
  const safeUrl = resolved ?? "";
  return {
    ...item,
    url: safeUrl,
    listingUrl: safeUrl,
  };
}

function parseSourceCounts(
  raw: unknown,
  sources: SourceStatus[]
): Record<string, number> {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const result: Record<string, number> = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof value === "number" && Number.isFinite(value)) {
        result[key] = value;
      }
    }
    if (Object.keys(result).length > 0) return result;
  }

  const fallbackCounts: Record<string, number> = {};
  for (const src of sources) {
    fallbackCounts[src.name] = src.fetched;
  }
  return fallbackCounts;
}

function parseWarnings(
  raw: unknown,
  sourceCounts: Record<string, number>
): string[] {
  const list = Array.isArray(raw)
    ? raw.filter(
        (item): item is string => typeof item === "string" && item.trim().length > 0
      )
    : [];

  // Defensive check: ensure any source with 0 listings triggers a warning
  for (const [sourceName, count] of Object.entries(sourceCounts)) {
    if (count === 0) {
      const alreadyMentioned = list.some((w) => w.includes(sourceName));
      if (!alreadyMentioned) {
        list.push(`${sourceName} kaynağından 0 ilan alındı.`);
      }
    }
  }

  return list;
}

/**
 * Öncelikle src/data/listings.json dosyasını okur.
 * Göreceli veya eksik URL'leri kaynak kök domainine göre tam https:// adresine çevirir.
 * Dosya yoksa, boşsa veya bozuksa mockListings.ts verisine güvenli fallback yapar.
 */
export function loadListings(): LoadedListingsData {
  const jsonPath = path.join(process.cwd(), "src", "data", "listings.json");

  try {
    if (!fs.existsSync(jsonPath)) {
      return createFallbackData();
    }

    const raw = fs.readFileSync(jsonPath, "utf8").trim();
    if (!raw) {
      return createFallbackData();
    }

    const parsed = JSON.parse(raw) as
      | {
          updatedAt?: unknown;
          referenceDate?: unknown;
          newCount?: unknown;
          sourceCounts?: unknown;
          warnings?: unknown;
          sources?: unknown;
          listings?: unknown;
        }
      | unknown[];

    const rawList = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.listings)
        ? parsed.listings
        : [];

    const validListings = rawList
      .filter(isValidBaseListing)
      .map(normalizeListingUrls);

    if (validListings.length === 0) {
      return createFallbackData();
    }

    const updatedAt =
      !Array.isArray(parsed) && typeof parsed?.updatedAt === "string"
        ? parsed.updatedAt
        : null;

    const referenceDate =
      !Array.isArray(parsed) && typeof parsed?.referenceDate === "string"
        ? parsed.referenceDate
        : updatedAt
          ? updatedAt.slice(0, 10)
          : REFERENCE_TODAY;

    const sources =
      !Array.isArray(parsed) && Array.isArray(parsed?.sources)
        ? (parsed.sources as SourceStatus[])
        : [];

    const newCount =
      !Array.isArray(parsed) &&
      typeof parsed?.newCount === "number" &&
      Number.isFinite(parsed.newCount) &&
      parsed.newCount >= 0
        ? parsed.newCount
        : 0;

    const sourceCounts = parseSourceCounts(
      !Array.isArray(parsed) ? parsed?.sourceCounts : undefined,
      sources
    );

    const warnings = parseWarnings(
      !Array.isArray(parsed) ? parsed?.warnings : undefined,
      sourceCounts
    );

    return {
      listings: validListings,
      updatedAt,
      referenceDate,
      isFallback: false,
      sources,
      newCount,
      sourceCounts,
      warnings,
    };
  } catch {
    return createFallbackData();
  }
}

function createFallbackData(): LoadedListingsData {
  return {
    listings: mockListings.map(normalizeListingUrls),
    updatedAt: null,
    referenceDate: REFERENCE_TODAY,
    isFallback: true,
    sources: [],
    newCount: 0,
    sourceCounts: {},
    warnings: [],
  };
}
