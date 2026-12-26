"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  Building2,
  ChevronDown,
  EyeOff,
  Globe,
  MapPin,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { EDUCATION_LEVELS, type EducationLevel } from "@/data/mockListings";
import type { QuickScope } from "@/components/SummaryCards";

export type SortOption =
  | "eligibility_desc"
  | "deadline_asc"
  | "newest_desc"
  | "quota_desc"
  | "min_score_asc";

interface FilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedLevel: EducationLevel | "ALL";
  onLevelChange: (level: EducationLevel | "ALL") => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  selectedInstitution: string;
  onInstitutionChange: (institution: string) => void;
  selectedSource: string;
  onSourceChange: (source: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  hideReviewed: boolean;
  onHideReviewedChange: (value: boolean) => void;
  noInterviewOnly: boolean;
  onNoInterviewOnlyChange: (value: boolean) => void;
  quickScope: QuickScope;
  onClearQuickScope: () => void;
  cities: string[];
  institutions: string[];
  sources: string[];
  totalMatched: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onResetAll: () => void;
}

const SCOPE_LABELS: Record<Exclude<QuickScope, "all">, string> = {
  today: "Bugün Yeni",
  active: "Başvurusu Devam Edenler",
  saved: "Kaydedilenler",
};

export function FilterBar({
  search,
  onSearchChange,
  selectedLevel,
  onLevelChange,
  selectedCity,
  onCityChange,
  selectedInstitution,
  onInstitutionChange,
  selectedSource,
  onSourceChange,
  sortBy,
  onSortChange,
  hideReviewed,
  onHideReviewedChange,
  noInterviewOnly,
  onNoInterviewOnlyChange,
  quickScope,
  onClearQuickScope,
  cities,
  institutions,
  sources,
  totalMatched,
  totalCount,
  hasActiveFilters,
  onResetAll,
}: FilterBarProps) {
  const [panelOpen, setPanelOpen] = useState(false);

  const advancedFilterCount =
    (selectedSource !== "ALL" ? 1 : 0) +
    (selectedCity !== "ALL" ? 1 : 0) +
    (selectedInstitution !== "ALL" ? 1 : 0) +
    (sortBy !== "deadline_asc" ? 1 : 0) +
    (noInterviewOnly ? 1 : 0) +
    (hideReviewed ? 1 : 0);

  return (
    <section
      aria-label="İlan filtreleri"
      className="rounded-2xl border border-slate-200/85 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-3.5"
    >
      {/* Single Compact Main Row: Left Level Tabs | Center Search | Right Filters Dropdown Button */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-3">
        {/* Left: Education Level */}
        <div
          role="group"
          aria-label="Öğrenim düzeyi filtresi"
          className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1"
        >
          <button
            type="button"
            onClick={() => onLevelChange("ALL")}
            aria-pressed={selectedLevel === "ALL"}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all sm:px-3 ${
              selectedLevel === "ALL"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:bg-white/75 hover:text-slate-900"
            }`}
          >
            Tümü
          </button>
          {EDUCATION_LEVELS.map((level) => {
            const active = selectedLevel === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => onLevelChange(level)}
                aria-pressed={active}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all sm:px-3 ${
                  active
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-white/75 hover:text-slate-900"
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>

        {/* Center: Search */}
        <div className="relative flex-1">
          <label htmlFor="kpss-search" className="sr-only">
            İlanlarda ara
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="kpss-search"
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Kurum, kadro veya şehir ara..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Aramayı temizle"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Right: Filters Dropdown Trigger */}
        <div className="flex items-center justify-between gap-2 lg:justify-end">
          <span className="text-xs text-slate-500 lg:hidden">
            <strong className="font-semibold tabular-nums text-slate-900">
              {totalMatched}
            </strong>{" "}
            / {totalCount} ilan
          </span>

          <button
            type="button"
            aria-expanded={panelOpen}
            aria-controls="advanced-filters-panel"
            onClick={() => setPanelOpen((prev) => !prev)}
            className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-all ${
              panelOpen || advancedFilterCount > 0
                ? "border-blue-200 bg-blue-50/80 text-blue-700 ring-1 ring-blue-600/15"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filtreler</span>
            {advancedFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-bold tabular-nums text-white">
                {advancedFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                panelOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expandable Advanced Filters Panel */}
      {panelOpen && (
        <div
          id="advanced-filters-panel"
          className="mt-3 space-y-3.5 border-t border-slate-100 pt-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Kaynak */}
            {sources.length > 1 && (
              <div>
                <label
                  htmlFor="filter-source"
                  className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600"
                >
                  <Globe className="h-3.5 w-3.5 text-slate-400" />
                  <span>Kaynak</span>
                </label>
                <select
                  id="filter-source"
                  value={selectedSource}
                  onChange={(e) => onSourceChange(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                >
                  <option value="ALL">Tüm Kaynaklar</option>
                  {sources.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Şehir */}
            <div>
              <label
                htmlFor="filter-city"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600"
              >
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                <span>Şehir</span>
              </label>
              <select
                id="filter-city"
                value={selectedCity}
                onChange={(e) => onCityChange(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              >
                <option value="ALL">Tüm Şehirler</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Kurum */}
            <div>
              <label
                htmlFor="filter-institution"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600"
              >
                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                <span>Kurum</span>
              </label>
              <select
                id="filter-institution"
                value={selectedInstitution}
                onChange={(e) => onInstitutionChange(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              >
                <option value="ALL">Tüm Kurumlar</option>
                {institutions.map((institution) => (
                  <option key={institution} value={institution}>
                    {institution}
                  </option>
                ))}
              </select>
            </div>

            {/* Sıralama */}
            <div>
              <label
                htmlFor="filter-sort"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                <span>Sıralama</span>
              </label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              >
                <option value="deadline_asc">Son Başvuru (En Yakın)</option>
                <option value="eligibility_desc">Uygunluk (Profilime Göre)</option>
                <option value="newest_desc">En Yeni İlanlar</option>
                <option value="quota_desc">Kontenjan (En Yüksek)</option>
                <option value="min_score_asc">Taban Puan (En Düşük)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={noInterviewOnly}
                onClick={() => onNoInterviewOnlyChange(!noInterviewOnly)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                  noInterviewOnly
                    ? "border-teal-200 bg-teal-50 text-teal-800 ring-1 ring-teal-600/20"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Sadece Mülakatsız
              </button>

              <button
                type="button"
                aria-pressed={hideReviewed}
                onClick={() => onHideReviewedChange(!hideReviewed)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                  hideReviewed
                    ? "border-blue-200 bg-blue-50 text-blue-800 ring-1 ring-blue-600/20"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <EyeOff className="h-3.5 w-3.5" />
                İncelenenleri Gizle
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tümünü Temizle
              </button>
            )}
          </div>
        </div>
      )}

      {/* Slim status line only when desktop count or active scope/filters exist */}
      <div className="mt-2.5 hidden items-center justify-between gap-2 border-t border-slate-100/80 pt-2 text-xs text-slate-500 lg:flex">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>
            <strong className="font-semibold tabular-nums text-slate-900">
              {totalMatched}
            </strong>{" "}
            / {totalCount} ilan listeleniyor
          </span>

          {quickScope !== "all" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {SCOPE_LABELS[quickScope]}
              <button
                type="button"
                onClick={onClearQuickScope}
                aria-label="Görünüm filtresini kaldır"
                className="rounded-full p-0.5 hover:bg-white/20"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
          >
            <RotateCcw className="h-3 w-3" />
            Temizle
          </button>
        )}
      </div>
    </section>
  );
}
