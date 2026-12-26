import { REFERENCE_TODAY, type KpssListing } from "@/data/mockListings";

const TURKISH_MONTHS_SHORT = [
  "Oca",
  "Şub",
  "Mar",
  "Nis",
  "May",
  "Haz",
  "Tem",
  "Ağu",
  "Eyl",
  "Eki",
  "Kas",
  "Ara",
];

function parseIsoDateUtc(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Date.UTC(year, (month ?? 1) - 1, day ?? 1);
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a crisp Turkish short date (e.g., "08 Oca 2027").
 */
export function formatTurkishDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const monthLabel = TURKISH_MONTHS_SHORT[(month ?? 1) - 1] ?? "";
  return `${String(day ?? 1).padStart(2, "0")} ${monthLabel} ${year}`;
}

/**
 * Formats an ISO timestamp deterministically in Europe/Istanbul timezone
 * (e.g., "26 Ara 2026, 17:26") for consistent SSR and client rendering.
 */
export function formatTurkishDateTime(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return formatTurkishDate(REFERENCE_TODAY);
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(parsed);

  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const monthNum = Number.parseInt(
    parts.find((p) => p.type === "month")?.value ?? "1",
    10
  );
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const monthLabel = TURKISH_MONTHS_SHORT[monthNum - 1] ?? "";

  return `${day} ${monthLabel} ${year}, ${hour}:${minute}`;
}

/**
 * Calculates calendar days remaining until deadline relative to referenceDate.
 * Returns null when deadline is unavailable.
 */
export function getDaysRemaining(
  deadline: string | null,
  referenceDate: string = REFERENCE_TODAY
): number | null {
  if (!deadline) return null;
  const diffMs = parseIsoDateUtc(deadline) - parseIsoDateUtc(referenceDate);
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function isListingActive(
  listing: Pick<KpssListing, "deadline" | "isActive">,
  referenceDate: string = REFERENCE_TODAY
): boolean {
  if (listing.deadline) {
    const days = getDaysRemaining(listing.deadline, referenceDate);
    return days !== null && days >= 0;
  }
  return listing.isActive ?? true;
}

export type DeadlineTone = "expired" | "urgent" | "soon" | "normal" | "active";

export function getDeadlineBadgeInfo(
  listing: Pick<KpssListing, "deadline" | "publishedAt" | "isActive">,
  referenceDate: string = REFERENCE_TODAY
): {
  label: string;
  tone: DeadlineTone;
} {
  if (listing.deadline) {
    const days = getDaysRemaining(listing.deadline, referenceDate) ?? 0;

    if (days < 0) {
      return { label: "Başvuru Kapandı", tone: "expired" };
    }
    if (days === 0) {
      return { label: "Son Gün!", tone: "urgent" };
    }
    if (days <= 3) {
      return { label: `Son ${days} gün`, tone: "urgent" };
    }
    if (days <= 7) {
      return { label: `${days} gün kaldı`, tone: "soon" };
    }
    return { label: `${days} gün kaldı`, tone: "normal" };
  }

  if (listing.publishedAt > referenceDate) {
    return { label: "Yakında Başlıyor", tone: "soon" };
  }

  if (listing.isActive ?? true) {
    return { label: "Aktif İlan", tone: "active" };
  }

  return { label: "Duyuru", tone: "expired" };
}

export function formatNumberTR(value: number): string {
  return new Intl.NumberFormat("tr-TR").format(value);
}
