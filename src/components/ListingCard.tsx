"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Info,
  Link2Off,
  MapPin,
  StickyNote,
  XCircle,
} from "lucide-react";
import type { InstitutionAccent, KpssListing } from "@/data/mockListings";
import type {
  ComputedEligibility,
  ComputedEligibilityStatus,
} from "@/lib/eligibility";
import {
  formatTurkishDate,
  getDeadlineBadgeInfo,
  type DeadlineTone,
} from "@/lib/dateUtils";
import {
  extractSbbKod,
  isSbbSessionDetailUrl,
  resolveListingUrl,
  SOURCE_ROOT_DOMAINS,
} from "@/lib/urlUtils";

interface ListingCardProps {
  listing: KpssListing;
  eligibility: ComputedEligibility;
  referenceDate: string;
  isSaved: boolean;
  isReviewed: boolean;
  hasNote?: boolean;
  onToggleSaved: (id: string) => void;
  onOpenDetail: (listing: KpssListing) => void;
}

const ACCENT_STYLES: Record<InstitutionAccent, string> = {
  blue: "bg-blue-50 text-blue-700 ring-blue-600/15",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-600/15",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  rose: "bg-rose-50 text-rose-700 ring-rose-600/15",
  teal: "bg-teal-50 text-teal-700 ring-teal-600/15",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/15",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

const ELIGIBILITY_STYLES: Record<
  ComputedEligibilityStatus,
  { badge: string; icon: typeof CheckCircle2 }
> = {
  tam_uygun: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    icon: CheckCircle2,
  },
  sartli_uygun: {
    badge: "bg-amber-50 text-amber-800 ring-amber-600/25",
    icon: AlertCircle,
  },
  uyumsuz: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    icon: XCircle,
  },
  bilgi: {
    badge: "bg-slate-100 text-slate-600 ring-slate-500/20",
    icon: Info,
  },
};

const DEADLINE_TEXT_STYLES: Record<DeadlineTone, string> = {
  expired: "text-slate-400",
  urgent: "font-semibold text-rose-600",
  soon: "font-semibold text-amber-700",
  normal: "text-slate-600",
  active: "font-medium text-emerald-700",
};

export function ListingCard({
  listing,
  eligibility,
  referenceDate,
  isSaved,
  isReviewed,
  hasNote = false,
  onToggleSaved,
  onOpenDetail,
}: ListingCardProps) {
  const [copiedKod, setCopiedKod] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const eligibilityConfig = ELIGIBILITY_STYLES[eligibility.status];
  const EligibilityIcon = eligibilityConfig.icon;
  const deadlineInfo = getDeadlineBadgeInfo(listing, referenceDate);
  const isExpired = deadlineInfo.tone === "expired";
  const accentClass =
    ACCENT_STYLES[listing.institutionAccent] ?? ACCENT_STYLES.blue;

  const resolvedUrl = resolveListingUrl(
    listing.listingUrl || listing.url,
    listing.source,
    listing.applicationChannel
  );
  const isSbbListing =
    listing.source === "SBB Kamu İlan" || isSbbSessionDetailUrl(resolvedUrl);
  const sbbKod = isSbbListing ? extractSbbKod(resolvedUrl) : null;
  const sbbPortalUrl = `${SOURCE_ROOT_DOMAINS.sbbKamuIlan}/`;

  const handleCopySbbKod = async () => {
    if (!sbbKod) return;
    try {
      await navigator.clipboard.writeText(sbbKod);
      setCopiedKod(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKod(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const dateText = listing.deadline
    ? `Son Başvuru: ${formatTurkishDate(listing.deadline)}`
    : listing.publishedAt > referenceDate
      ? `Başlangıç: ${formatTurkishDate(listing.publishedAt)}`
      : `Yayın: ${formatTurkishDate(listing.publishedAt)}`;

  return (
    <article
      className={`group flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all duration-150 ${
        isExpired
          ? "border-slate-200/75 bg-slate-50/75 opacity-80"
          : isReviewed
            ? "border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-sm"
            : "border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-blue-200 hover:shadow-[0_8px_24px_-12px_rgba(37,99,235,0.16)]"
      }`}
    >
      {/* Top: Institution + Suitability Badge */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold tracking-tight ring-1 ring-inset ${accentClass}`}
              aria-hidden="true"
            >
              {listing.institutionShort}
            </span>
            <p className="truncate text-xs font-semibold text-slate-600">
              {listing.institution}
            </p>
            {isReviewed && (
              <span
                className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-emerald-700"
                title="İncelendi olarak işaretlendi"
              >
                <Check className="h-3.5 w-3.5" />
              </span>
            )}
            {hasNote && (
              <span
                className="inline-flex shrink-0 items-center text-blue-600"
                title="Bu ilana eklenmiş notunuz var"
              >
                <StickyNote className="h-3.5 w-3.5" />
              </span>
            )}
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${eligibilityConfig.badge}`}
            title={eligibility.summary}
          >
            <EligibilityIcon className="h-3 w-3 shrink-0" />
            {eligibility.label}
          </span>
        </div>

        {/* Title */}
        <button
          type="button"
          onClick={() => onOpenDetail(listing)}
          className="block w-full text-left focus:outline-none focus-visible:underline"
        >
          <h3 className="font-display text-[15px] font-bold leading-snug text-slate-900 line-clamp-2 transition-colors group-hover:text-blue-700 sm:text-base">
            {listing.position}
          </h3>
        </button>

        {/* Single-line concise summary */}
        <p className="truncate text-xs text-slate-500">{eligibility.summary}</p>
      </div>

      {/* Footer: City + Deadline/Status & Actions */}
      <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            {listing.city}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            •
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{dateText}</span>
          </span>
          <span
            className={`text-[11px] ${DEADLINE_TEXT_STYLES[deadlineInfo.tone]}`}
          >
            ({deadlineInfo.label})
          </span>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenDetail(listing)}
            className="inline-flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 sm:flex-none"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>İncele</span>
          </button>

          <button
            type="button"
            aria-pressed={isSaved}
            onClick={() => onToggleSaved(listing.id)}
            className={`inline-flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-all sm:flex-none ${
              isSaved
                ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/80"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isSaved ? "fill-amber-500 text-amber-600" : ""}`}
            />
            <span>{isSaved ? "Kaydedildi" : "Kaydet"}</span>
          </button>

          {isSbbListing ? (
            <>
              {sbbKod && (
                <button
                  type="button"
                  onClick={handleCopySbbKod}
                  className={`inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors sm:flex-none ${
                    copiedKod
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {copiedKod ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKod ? "Kopyalandı" : "Kodu Kopyala"}</span>
                </button>
              )}
              <a
                href={sbbPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-none ${
                  isExpired
                    ? "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                    : "bg-blue-600 text-white shadow-2xs hover:bg-blue-700"
                }`}
              >
                <span>Portalı Aç</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </>
          ) : resolvedUrl ? (
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex h-8.5 flex-1 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-none ${
                isExpired
                  ? "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                  : "bg-blue-600 text-white shadow-2xs hover:bg-blue-700"
              }`}
            >
              <span>İlana Git</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex h-8.5 flex-1 cursor-not-allowed items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-400 sm:flex-none"
            >
              <Link2Off className="h-3 w-3" />
              <span>Resmi link yok</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
