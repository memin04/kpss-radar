"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ClockAlert,
  Download,
  FileText,
  FilterX,
  Inbox,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  mockListings,
  REFERENCE_TODAY,
  type EducationLevel,
  type KpssListing,
} from "@/data/mockListings";
import type {
  HealthHistoryEntry,
  LoadedListingsData,
} from "@/lib/loadListings";
import {
  evaluateListingEligibility,
  type ComputedEligibility,
  type UserProfile,
} from "@/lib/eligibility";
import { useStoredIds } from "@/hooks/useStoredIds";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useListingNotes } from "@/hooks/useListingNotes";
import {
  formatTurkishDateTime,
  getDaysRemaining,
  isListingActive,
} from "@/lib/dateUtils";
import {
  exportSavedAsCsv,
  exportSavedAsMarkdown,
} from "@/lib/exportListings";
import { RadarHeader } from "@/components/RadarHeader";
import { SummaryCards, type QuickScope } from "@/components/SummaryCards";
import { FilterBar, type SortOption } from "@/components/FilterBar";
import { ListingCard } from "@/components/ListingCard";
import { ListingDetailModal } from "@/components/ListingDetailModal";
import { ProfileModal } from "@/components/ProfileModal";

const DEFAULT_FALLBACK_SAVED_IDS = mockListings
  .filter((item) => item.defaultSaved)
  .map((item) => item.id);

const DEFAULT_FALLBACK_REVIEWED_IDS = mockListings
  .filter((item) => item.defaultReviewed)
  .map((item) => item.id);

const EMPTY_IDS: string[] = [];
const EMPTY_SOURCE_COUNTS: Record<string, number> = {};
const EMPTY_WARNINGS: string[] = [];
const EMPTY_HISTORY: HealthHistoryEntry[] = [];
const PAGE_SIZE = 24;

interface KpssDashboardProps {
  initialData?: LoadedListingsData;
}

export function KpssDashboard({ initialData }: KpssDashboardProps) {
  const hasLiveListings =
    Boolean(initialData) &&
    !initialData?.isFallback &&
    Array.isArray(initialData?.listings) &&
    initialData.listings.length > 0;

  const listings = hasLiveListings ? initialData!.listings : mockListings;
  const isFallback = !hasLiveListings;
  const updatedAt = hasLiveListings ? initialData!.updatedAt : null;
  const referenceDate = hasLiveListings
    ? initialData!.referenceDate
    : REFERENCE_TODAY;
  const newCount = hasLiveListings ? initialData!.newCount : 0;
  const sourceCounts = hasLiveListings
    ? initialData!.sourceCounts
    : EMPTY_SOURCE_COUNTS;
  const warnings = hasLiveListings ? initialData!.warnings : EMPTY_WARNINGS;
  const healthHistory = hasLiveListings
    ? initialData!.healthHistory
    : EMPTY_HISTORY;

  const defaultSavedIds = isFallback ? DEFAULT_FALLBACK_SAVED_IDS : EMPTY_IDS;
  const defaultReviewedIds = isFallback
    ? DEFAULT_FALLBACK_REVIEWED_IDS
    : EMPTY_IDS;

  const { ids: savedIds, toggleId: toggleSavedId } = useStoredIds(
    "kpss-radar:saved-v1",
    defaultSavedIds
  );
  const { ids: reviewedIds, toggleId: toggleReviewedId } = useStoredIds(
    "kpss-radar:reviewed-v1",
    defaultReviewedIds
  );
  const { profile, saveProfile } = useUserProfile();
  const { notes, setNote } = useListingNotes();

  const [quickScope, setQuickScope] = useState<QuickScope>("all");
  const [search, setSearch] = useState("");
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel | "ALL">(
    "ALL"
  );
  const [selectedCity, setSelectedCity] = useState("ALL");
  const [selectedInstitution, setSelectedInstitution] = useState("ALL");
  const [selectedSource, setSelectedSource] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("deadline_asc");
  const [hideReviewed, setHideReviewed] = useState(false);
  const [noInterviewOnly, setNoInterviewOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [detailListing, setDetailListing] = useState<KpssListing | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const reviewedSet = useMemo(() => new Set(reviewedIds), [reviewedIds]);

  const eligibilityMap = useMemo(() => {
    const map = new Map<string, ComputedEligibility>();
    for (const item of listings) {
      map.set(item.id, evaluateListingEligibility(item, profile));
    }
    return map;
  }, [listings, profile]);

  const savedListings = useMemo(
    () => listings.filter((item) => savedSet.has(item.id)),
    [listings, savedSet]
  );

  // Kaydedilen veya profiline tam uygun ilanlarda son 48 saat (<= 2 gün) kalanlar
  const urgent48hListings = useMemo(() => {
    return listings
      .filter((item) => {
        const days = getDaysRemaining(item.deadline, referenceDate);
        if (days === null || days < 0 || days > 2) return false;
        const isSaved = savedSet.has(item.id);
        const isExactMatch = eligibilityMap.get(item.id)?.status === "tam_uygun";
        return isSaved || isExactMatch;
      })
      .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
  }, [listings, referenceDate, savedSet, eligibilityMap]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(listings.map((item) => item.city)));
    return unique.sort((a, b) => {
      if (a === "Türkiye Geneli") return -1;
      if (b === "Türkiye Geneli") return 1;
      return a.localeCompare(b, "tr");
    });
  }, [listings]);

  const institutions = useMemo(() => {
    const unique = Array.from(
      new Set(listings.map((item) => item.institution))
    );
    return unique.sort((a, b) => a.localeCompare(b, "tr"));
  }, [listings]);

  const sources = useMemo(() => {
    const unique = Array.from(
      new Set(
        listings
          .map((item) => item.source)
          .filter(
            (src): src is string => typeof src === "string" && src.length > 0
          )
      )
    );
    return unique.sort((a, b) => a.localeCompare(b, "tr"));
  }, [listings]);

  const summary = useMemo(() => {
    let todayCount = 0;
    let activeCount = 0;
    let urgentCount = 0;
    let validSavedCount = 0;

    for (const item of listings) {
      const active = isListingActive(item, referenceDate);
      const days = getDaysRemaining(item.deadline, referenceDate);
      if (active) {
        activeCount += 1;
        if (days !== null && days >= 0 && days <= 3) {
          urgentCount += 1;
        }
        if (
          item.isNewToday ||
          item.publishedAt === referenceDate ||
          item.discoveredAt === referenceDate
        ) {
          todayCount += 1;
        }
      }
      if (savedSet.has(item.id)) validSavedCount += 1;
    }

    return {
      todayCount,
      activeCount,
      urgentCount,
      savedCount: validSavedCount,
    };
  }, [listings, referenceDate, savedSet]);

  const filteredListings = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr-TR");

    const filtered = listings.filter((item) => {
      const active = isListingActive(item, referenceDate);

      if (quickScope === "today") {
        const isToday =
          item.isNewToday ||
          item.publishedAt === referenceDate ||
          item.discoveredAt === referenceDate;
        if (!isToday || !active) return false;
      } else if (quickScope === "active") {
        if (!active) return false;
      } else if (quickScope === "saved") {
        if (!savedSet.has(item.id)) return false;
      }

      if (selectedLevel !== "ALL" && item.educationLevel !== selectedLevel) {
        return false;
      }
      if (selectedCity !== "ALL" && item.city !== selectedCity) {
        return false;
      }
      if (
        selectedInstitution !== "ALL" &&
        item.institution !== selectedInstitution
      ) {
        return false;
      }
      if (selectedSource !== "ALL" && item.source !== selectedSource) {
        return false;
      }
      if (noInterviewOnly && item.hasInterview) {
        return false;
      }
      if (hideReviewed && reviewedSet.has(item.id)) {
        return false;
      }

      if (query.length > 0) {
        const computed = eligibilityMap.get(item.id);
        const haystack = [
          item.institution,
          item.position,
          item.departmentDetail,
          item.city,
          item.educationLevel,
          item.kpssScoreType,
          computed?.label ?? item.eligibilityLabel,
          item.employmentType,
          item.source ?? "",
          notes[item.id] ?? "",
        ]
          .join(" ")
          .toLocaleLowerCase("tr-TR");

        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "eligibility_desc") {
        const scoreA = eligibilityMap.get(a.id)?.score ?? 0;
        const scoreB = eligibilityMap.get(b.id)?.score ?? 0;
        if (scoreA !== scoreB) return scoreB - scoreA;
        return (a.deadline ?? "9999-12-31").localeCompare(
          b.deadline ?? "9999-12-31"
        );
      }

      if (sortBy === "deadline_asc") {
        const activeA = isListingActive(a, referenceDate);
        const activeB = isListingActive(b, referenceDate);
        if (activeA !== activeB) return activeA ? -1 : 1;

        const daysA = getDaysRemaining(a.deadline, referenceDate);
        const daysB = getDaysRemaining(b.deadline, referenceDate);

        if (daysA !== null && daysB !== null) {
          if (daysA !== daysB) return daysA - daysB;
        } else if (daysA !== null) {
          return -1;
        } else if (daysB !== null) {
          return 1;
        }

        return b.publishedAt.localeCompare(a.publishedAt);
      }

      if (sortBy === "newest_desc") {
        if (b.publishedAt !== a.publishedAt) {
          return b.publishedAt.localeCompare(a.publishedAt);
        }
        return (a.deadline ?? "9999-12-31").localeCompare(
          b.deadline ?? "9999-12-31"
        );
      }

      if (sortBy === "quota_desc") {
        return (b.quota ?? 0) - (a.quota ?? 0);
      }

      const scoreA = a.minScore ?? Number.POSITIVE_INFINITY;
      const scoreB = b.minScore ?? Number.POSITIVE_INFINITY;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return (b.quota ?? 0) - (a.quota ?? 0);
    });
  }, [
    listings,
    referenceDate,
    quickScope,
    search,
    selectedLevel,
    selectedCity,
    selectedInstitution,
    selectedSource,
    noInterviewOnly,
    hideReviewed,
    sortBy,
    savedSet,
    reviewedSet,
    eligibilityMap,
    notes,
  ]);

  const visibleListings = useMemo(
    () => filteredListings.slice(0, visibleCount),
    [filteredListings, visibleCount]
  );

  const remainingCount = Math.max(
    0,
    filteredListings.length - visibleListings.length
  );

  const hasActiveFilters =
    quickScope !== "all" ||
    search.trim().length > 0 ||
    selectedLevel !== "ALL" ||
    selectedCity !== "ALL" ||
    selectedInstitution !== "ALL" ||
    selectedSource !== "ALL" ||
    hideReviewed ||
    noInterviewOnly ||
    sortBy !== "deadline_asc";

  const handleSelectScope = useCallback((scope: QuickScope) => {
    setQuickScope(scope);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleLevelChange = useCallback((level: EducationLevel | "ALL") => {
    setSelectedLevel(level);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleCityChange = useCallback((city: string) => {
    setSelectedCity(city);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleInstitutionChange = useCallback((institution: string) => {
    setSelectedInstitution(institution);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleSourceChange = useCallback((source: string) => {
    setSelectedSource(source);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleSortChange = useCallback((sort: SortOption) => {
    setSortBy(sort);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleHideReviewedChange = useCallback((value: boolean) => {
    setHideReviewed(value);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleNoInterviewOnlyChange = useCallback((value: boolean) => {
    setNoInterviewOnly(value);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleResetAll = useCallback(() => {
    setQuickScope("all");
    setSearch("");
    setSelectedLevel("ALL");
    setSelectedCity("ALL");
    setSelectedInstitution("ALL");
    setSelectedSource("ALL");
    setHideReviewed(false);
    setNoInterviewOnly(false);
    setSortBy("deadline_asc");
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleToggleSaved = useCallback(
    (id: string) => {
      const added = toggleSavedId(id);
      showToast(
        added ? "İlan kaydedilenlere eklendi" : "İlan kaydedilenlerden çıkarıldı"
      );
    },
    [toggleSavedId, showToast]
  );

  const handleToggleReviewed = useCallback(
    (id: string) => {
      const marked = toggleReviewedId(id);
      showToast(
        marked
          ? "İlan incelendi olarak işaretlendi"
          : "İncelendi işareti kaldırıldı"
      );
    },
    [toggleReviewedId, showToast]
  );

  const handleSaveProfile = useCallback(
    (nextProfile: UserProfile) => {
      saveProfile(nextProfile);
      showToast("Profil tercihleri kaydedildi, uygunluklar güncellendi");
    },
    [saveProfile, showToast]
  );

  const handleExportCsv = useCallback(() => {
    if (savedListings.length === 0) return;
    exportSavedAsCsv(savedListings, eligibilityMap, notes, referenceDate);
    showToast(`${savedListings.length} kaydedilen ilan CSV olarak indirildi`);
  }, [savedListings, eligibilityMap, notes, referenceDate, showToast]);

  const handleExportMarkdown = useCallback(() => {
    if (savedListings.length === 0) return;
    exportSavedAsMarkdown(savedListings, eligibilityMap, notes, referenceDate);
    showToast(
      `${savedListings.length} kaydedilen ilan Markdown olarak indirildi`
    );
  }, [savedListings, eligibilityMap, notes, referenceDate, showToast]);

  const sourceCountsSummary = useMemo(() => {
    const entries = Object.entries(sourceCounts);
    if (entries.length === 0) return "";
    return entries.map(([name, count]) => `${name}: ${count}`).join(" · ");
  }, [sourceCounts]);

  return (
    <div className="min-h-screen bg-[#F6F8FB] bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.055),_transparent_50%)] text-slate-900 flex flex-col">
      <RadarHeader
        newTodayCount={summary.todayCount}
        updatedAt={updatedAt}
        isFallback={isFallback}
        warningsCount={warnings.length}
        profile={profile}
        onOpenProfile={() => setProfileOpen(true)}
        onBrandClick={handleResetAll}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3.5 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 lg:px-8">
        {/* Top utility row: 'Güncellendi' badge + 7-run health dots + Saved CSV/Markdown Export */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {!isFallback && updatedAt && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Güncellendi</span>
                <span className="font-normal text-emerald-700/80 tabular-nums">
                  • {formatTurkishDateTime(updatedAt)}
                </span>
              </span>
            )}

            {!isFallback && healthHistory.length > 0 && (
              <div
                className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-[11px] text-slate-500 sm:inline-flex"
                title={`Son ${healthHistory.length} tarama geçmişi`}
              >
                <span>Tarama sağlığı:</span>
                <span className="inline-flex items-center gap-1">
                  {healthHistory.map((run) => {
                    const summaryTitle = `${run.date} • ${Object.entries(
                      run.sourceCounts
                    )
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(", ")}`;
                    return (
                      <span
                        key={run.checkedAt}
                        title={summaryTitle}
                        className={`h-2 w-2 rounded-full ${
                          run.warningsCount > 0
                            ? "bg-amber-400"
                            : "bg-emerald-500"
                        }`}
                      />
                    );
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Saved Listings One-Click Export (CSV & Markdown) */}
          <div className="flex items-center gap-1.5">
            <span className="hidden text-[11px] font-medium text-slate-500 sm:inline">
              Kaydedilenleri dışa aktar ({savedListings.length}):
            </span>
            <button
              type="button"
              disabled={savedListings.length === 0}
              onClick={handleExportCsv}
              title={
                savedListings.length > 0
                  ? "Kaydedilen ilanları CSV olarak indir"
                  : "Dışa aktarmak için önce en az bir ilan kaydedin"
              }
              className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-3 w-3 text-slate-500" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              disabled={savedListings.length === 0}
              onClick={handleExportMarkdown}
              title={
                savedListings.length > 0
                  ? "Kaydedilen ilanları Markdown (.md) olarak indir"
                  : "Dışa aktarmak için önce en az bir ilan kaydedin"
              }
              className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <FileText className="h-3 w-3 text-slate-500" />
              <span>Markdown</span>
            </button>
          </div>
        </div>

        {/* Fallback notice only when listings.json is empty or missing */}
        {isFallback && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-xs text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Örnek veri modu:</strong>{" "}
              <code className="rounded bg-amber-100/80 px-1.5 py-0.5 font-mono text-[11px]">
                src/data/listings.json
              </code>{" "}
              boş veya okunamadığı için yedek ilanlar gösteriliyor. Canlı
              verileri çekmek için{" "}
              <code className="rounded bg-amber-100/80 px-1.5 py-0.5 font-mono text-[11px]">
                npm run fetch
              </code>{" "}
              çalıştırın.
            </span>
          </div>
        )}

        {/* Monitoring warnings strip when any source returned 0 or failed */}
        {!isFallback && warnings.length > 0 && (
          <div
            role="alert"
            className="flex flex-col gap-1 rounded-xl border border-amber-200/85 bg-amber-50/75 px-3.5 py-2.5 text-xs text-amber-900"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>Tarama Uyarısı ({warnings.length})</span>
            </div>
            <ul className="space-y-0.5 pl-5.5 text-[11px] text-amber-800 list-disc">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Short newCount summary line aligned with 'Bugün Yeni' */}
        {!isFallback && newCount > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2 text-xs text-blue-900"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-600" />
              <span>
                Son taramada{" "}
                <strong className="font-bold tabular-nums">
                  +{newCount} yeni ilan
                </strong>{" "}
                eklendi
                {summary.todayCount > 0 && (
                  <>
                    {" "}
                    (Bugün Yeni:{" "}
                    <strong className="font-semibold tabular-nums">
                      {summary.todayCount}
                    </strong>
                    )
                  </>
                )}
                {sourceCountsSummary && (
                  <span className="hidden text-blue-700/80 sm:inline">
                    {" "}
                    • {sourceCountsSummary}
                  </span>
                )}
              </span>
            </div>
            {summary.todayCount > 0 && quickScope !== "today" && (
              <button
                type="button"
                onClick={() => handleSelectScope("today")}
                className="shrink-0 font-semibold text-blue-700 underline-offset-2 hover:underline"
              >
                Bugün Yeni ilanları gör →
              </button>
            )}
          </div>
        )}

        {/* Slim Son 48 Saat alert band for saved or profile-exact-match listings */}
        {urgent48hListings.length > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200/85 bg-rose-50/75 px-3.5 py-2 text-xs text-rose-900"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <ClockAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
              <span className="font-semibold">Son 48 Saat:</span>
              <span>
                Kaydedilen veya profilinize tam uygun{" "}
                <strong className="tabular-nums">
                  {urgent48hListings.length}
                </strong>{" "}
                ilan kapanmak üzere.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {urgent48hListings.slice(0, 2).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDetailListing(item)}
                  className="max-w-52 truncate rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200 transition-colors hover:bg-rose-100"
                >
                  {item.institution}
                </button>
              ))}
              {urgent48hListings.length > 2 && (
                <span className="text-[11px] font-semibold text-rose-700">
                  +{urgent48hListings.length - 2} ilan
                </span>
              )}
            </div>
          </div>
        )}

        {/* Compact Summary Cards */}
        <SummaryCards
          todayCount={summary.todayCount}
          activeCount={summary.activeCount}
          urgentCount={summary.urgentCount}
          savedCount={summary.savedCount}
          activeScope={quickScope}
          onSelectScope={handleSelectScope}
        />

        {/* Single-Row Compact Filter Bar + Expandable Filters Panel */}
        <FilterBar
          search={search}
          onSearchChange={handleSearchChange}
          selectedLevel={selectedLevel}
          onLevelChange={handleLevelChange}
          selectedCity={selectedCity}
          onCityChange={handleCityChange}
          selectedInstitution={selectedInstitution}
          onInstitutionChange={handleInstitutionChange}
          selectedSource={selectedSource}
          onSourceChange={handleSourceChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          hideReviewed={hideReviewed}
          onHideReviewedChange={handleHideReviewedChange}
          noInterviewOnly={noInterviewOnly}
          onNoInterviewOnlyChange={handleNoInterviewOnlyChange}
          quickScope={quickScope}
          onClearQuickScope={() => handleSelectScope("all")}
          cities={cities}
          institutions={institutions}
          sources={sources}
          totalMatched={filteredListings.length}
          totalCount={listings.length}
          hasActiveFilters={hasActiveFilters}
          onResetAll={handleResetAll}
        />

        {/* Listings Grid or Empty State */}
        <section aria-label="KPSS ilan listesi">
          {visibleListings.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                {visibleListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    eligibility={
                      eligibilityMap.get(listing.id) ??
                      evaluateListingEligibility(listing, profile)
                    }
                    referenceDate={referenceDate}
                    isSaved={savedSet.has(listing.id)}
                    isReviewed={reviewedSet.has(listing.id)}
                    hasNote={Boolean(notes[listing.id]?.trim())}
                    onToggleSaved={handleToggleSaved}
                    onOpenDetail={setDetailListing}
                  />
                ))}
              </div>

              {remainingCount > 0 && (
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50"
                  >
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                    <span>
                      Daha Fazla İlan Göster ({remainingCount} ilan daha)
                    </span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-14 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                {quickScope === "saved" ? (
                  <Inbox className="h-5 w-5" />
                ) : (
                  <FilterX className="h-5 w-5" />
                )}
              </div>
              <h2 className="mt-3.5 font-display text-base font-bold text-slate-900">
                {quickScope === "saved"
                  ? "Henüz kaydedilmiş ilan bulunmuyor"
                  : quickScope === "today"
                    ? "Bugün tarihli yeni ilan bulunmuyor"
                    : "Seçilen filtrelere uygun ilan bulunamadı"}
              </h2>
              <p className="mt-1 max-w-md text-xs sm:text-sm text-slate-500">
                {quickScope === "saved"
                  ? "İlgilendiğiniz ilanlardaki Kaydet butonuna basarak kişisel takip listenizi oluşturabilirsiniz."
                  : "Filtreleri temizleyerek tüm güncel KPSS ilanlarına göz atabilirsiniz."}
              </p>
              <button
                type="button"
                onClick={handleResetAll}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                Tüm İlanları Göster
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="mt-6 border-t border-slate-200/80 bg-white/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1.5 px-4 py-3.5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>
            <strong className="font-semibold text-slate-700">kpss-radar</strong>{" "}
            •{" "}
            {isFallback
              ? "Örnek veri seti (fallback)"
              : "ÖSYM, Kariyer Kapısı ve SBB Kamu İlan verileri"}
          </p>
          <p className="text-[11px] text-slate-500">
            Hazırlayan:{" "}
            <a
              href="https://github.com/memin04"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-700 transition-colors hover:text-blue-600"
            >
              Muhammet Emin Yakut
            </a>
          </p>
        </div>
      </footer>

      {/* Detail Modal with Notes, Qualification Codes, SBB Shortcut & Checklist */}
      <ListingDetailModal
        listing={detailListing}
        eligibility={
          detailListing
            ? (eligibilityMap.get(detailListing.id) ??
              evaluateListingEligibility(detailListing, profile))
            : null
        }
        referenceDate={referenceDate}
        isSaved={detailListing ? savedSet.has(detailListing.id) : false}
        isReviewed={detailListing ? reviewedSet.has(detailListing.id) : false}
        note={detailListing ? (notes[detailListing.id] ?? "") : ""}
        onNoteChange={setNote}
        onClose={() => setDetailListing(null)}
        onToggleSaved={handleToggleSaved}
        onToggleReviewed={handleToggleReviewed}
      />

      {/* Personal Profile Modal */}
      {profileOpen && (
        <ProfileModal
          profile={profile}
          availableCities={cities}
          onSave={handleSaveProfile}
          onClose={() => setProfileOpen(false)}
        />
      )}

      {/* Live Toast Feedback */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
      >
        {toastMessage && (
          <div className="rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-slate-900/20">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}
