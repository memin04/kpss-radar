"use client";

import { AlertTriangle, Clock3, Database, Radio, User } from "lucide-react";
import { REFERENCE_TODAY } from "@/data/mockListings";
import type { UserProfile } from "@/lib/eligibility";
import { formatTurkishDate, formatTurkishDateTime } from "@/lib/dateUtils";

interface RadarHeaderProps {
  newTodayCount: number;
  updatedAt: string | null;
  isFallback: boolean;
  warningsCount: number;
  profile: UserProfile;
  onOpenProfile: () => void;
  onBrandClick: () => void;
}

export function RadarHeader({
  newTodayCount,
  updatedAt,
  isFallback,
  warningsCount,
  profile,
  onOpenProfile,
  onBrandClick,
}: RadarHeaderProps) {
  const formattedUpdatedAt = updatedAt
    ? formatTurkishDateTime(updatedAt)
    : formatTurkishDate(REFERENCE_TODAY);

  const hasCustomPrefs =
    profile.preferredCities.length > 0 || profile.workPreference !== "all";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
        <button
          type="button"
          onClick={onBrandClick}
          className="group flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-xl"
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 text-white shadow-sm shadow-blue-600/25 transition-transform duration-200 group-hover:scale-[1.03]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4.5 w-4.5"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeOpacity="0.35"
              />
              <circle
                cx="12"
                cy="12"
                r="5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeOpacity="0.65"
              />
              <path
                d="M12 12L18.2 6.8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
            </svg>
            {(!isFallback || newTodayCount > 0) && (
              <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                kpss-radar
              </span>
              {isFallback ? (
                <span className="hidden rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 sm:inline-flex">
                  Örnek Veri
                </span>
              ) : warningsCount > 0 ? (
                <span
                  className="hidden items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 sm:inline-flex"
                  title={`${warningsCount} kaynak uyarısı mevcut`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  Kısmi Tarama
                </span>
              ) : (
                <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 sm:inline-flex">
                  Canlı Veri
                </span>
              )}
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              Kamu Personeli Alım Takip Paneli
            </p>
          </div>
        </button>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-2.5">
          {/* Son Güncelleme */}
          <div
            className="flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-slate-50/90 px-2.5 py-1.5 text-xs text-slate-600 sm:px-3"
            title={
              isFallback
                ? "listings.json bulunamadığı veya boş olduğu için örnek veriler gösteriliyor"
                : `Verilerin son güncellenme zamanı: ${formattedUpdatedAt}`
            }
          >
            {isFallback ? (
              <Database className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            ) : warningsCount > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            ) : (
              <Radio className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            )}
            <Clock3 className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 md:block" />
            <span className="text-slate-500">Son Güncelleme:</span>
            <span className="font-semibold tabular-nums text-slate-800">
              {isFallback ? "Örnek Veri" : formattedUpdatedAt}
            </span>
          </div>

          {/* Profilim Button */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition-all hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <span className="relative flex items-center">
              <User className="h-3.5 w-3.5 text-blue-600" />
              {hasCustomPrefs && (
                <span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-blue-600" />
              )}
            </span>
            <span>Profilim</span>
            <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
              {profile.educationLevel}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
