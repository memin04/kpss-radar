"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Bookmark,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  GraduationCap,
  Link2,
  Link2Off,
  MapPin,
  Plus,
  StickyNote,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { KpssListing } from "@/data/mockListings";
import type { ComputedEligibility } from "@/lib/eligibility";
import { useDocumentChecklist } from "@/hooks/useDocumentChecklist";
import {
  formatNumberTR,
  formatTurkishDate,
  getDeadlineBadgeInfo,
} from "@/lib/dateUtils";
import {
  extractQualificationCodes,
  lookupQualificationCode,
} from "@/lib/qualificationCodes";
import {
  extractSbbKod,
  isSbbSessionDetailUrl,
  resolveListingUrl,
  SOURCE_ROOT_DOMAINS,
} from "@/lib/urlUtils";

interface ListingDetailModalProps {
  listing: KpssListing | null;
  eligibility: ComputedEligibility | null;
  referenceDate: string;
  isSaved: boolean;
  isReviewed: boolean;
  note: string;
  onNoteChange: (listingId: string, text: string) => void;
  onClose: () => void;
  onToggleSaved: (id: string) => void;
  onToggleReviewed: (id: string) => void;
}

export function ListingDetailModal({
  listing,
  eligibility,
  referenceDate,
  isSaved,
  isReviewed,
  note,
  onNoteChange,
  onClose,
  onToggleSaved,
  onToggleReviewed,
}: ListingDetailModalProps) {
  const [newDocLabel, setNewDocLabel] = useState("");
  const [codeQuery, setCodeQuery] = useState("");
  const [copiedKod, setCopiedKod] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    items: checklistItems,
    checkedSet,
    completedCount,
    toggleItem,
    addCustomItem,
    removeCustomItem,
  } = useDocumentChecklist(listing);

  const qualificationCodes = useMemo(
    () => (listing ? extractQualificationCodes(listing) : []),
    [listing]
  );

  const lookupResult = useMemo(() => {
    const trimmed = codeQuery.trim();
    if (trimmed.length < 4) return null;
    return lookupQualificationCode(trimmed);
  }, [codeQuery]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!listing) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [listing, onClose]);

  if (!listing) return null;

  const deadlineInfo = getDeadlineBadgeInfo(listing, referenceDate);
  const resolvedUrl = resolveListingUrl(
    listing.listingUrl || listing.url,
    listing.source,
    listing.applicationChannel
  );
  const isSbbListing =
    listing.source === "SBB Kamu İlan" || isSbbSessionDetailUrl(resolvedUrl);
  const sbbKod = isSbbListing ? extractSbbKod(resolvedUrl) : null;
  const sbbPortalUrl = `${SOURCE_ROOT_DOMAINS.sbbKamuIlan}/`;
  const displayTargetUrl = isSbbListing ? sbbPortalUrl : resolvedUrl;

  const progressPercent =
    checklistItems.length > 0
      ? Math.round((completedCount / checklistItems.length) * 100)
      : 0;

  const handleAddDoc = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newDocLabel.trim()) return;
    addCustomItem(newDocLabel);
    setNewDocLabel("");
  };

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

  const eligibilityTone =
    eligibility?.status === "tam_uygun"
      ? "bg-emerald-50/80 text-emerald-900 ring-emerald-600/15"
      : eligibility?.status === "sartli_uygun"
        ? "bg-amber-50/80 text-amber-950 ring-amber-600/20"
        : eligibility?.status === "uyumsuz"
          ? "bg-rose-50/80 text-rose-950 ring-rose-600/20"
          : "bg-slate-100/85 text-slate-900 ring-slate-500/20";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="listing-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-700">
              <Building2 className="h-3.5 w-3.5" />
              <span>{listing.institution}</span>
              {listing.source && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                  {listing.source}
                </span>
              )}
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {listing.hasInterview ? "Sözlü / Uygulamalı" : "Mülakatsız"}
              </span>
            </div>
            <h2
              id="listing-modal-title"
              className="mt-1.5 font-display text-lg font-bold text-slate-900 sm:text-xl"
            >
              {listing.position}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {listing.departmentDetail}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Detay penceresini kapat"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Key info grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <GraduationCap className="h-3.5 w-3.5" />
              Düzey
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {listing.educationLevel}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              Şehir
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {listing.city}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Award className="h-3.5 w-3.5" />
              Puan Türü
            </div>
            <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
              {listing.minScore != null
                ? `${listing.kpssScoreType} (${listing.minScore}+)`
                : listing.kpssScoreType}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Users className="h-3.5 w-3.5" />
              Kontenjan
            </div>
            <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
              {listing.quota != null && listing.quota > 0
                ? `${formatNumberTR(listing.quota)} Kişi`
                : "İlanda Belirtilir"}
            </p>
          </div>
        </div>

        {/* Dates & Channel */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <Calendar className="h-4 w-4 text-blue-600" />
            <span>
              {listing.publishedAt > referenceDate ? "Başlangıç:" : "Yayın:"}{" "}
              <strong className="text-slate-800">
                {formatTurkishDate(listing.publishedAt)}
              </strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Son Başvuru:{" "}
              <strong className="text-slate-900">
                {listing.deadline
                  ? formatTurkishDate(listing.deadline)
                  : "İlanda Belirtilir"}
              </strong>
            </span>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
            {deadlineInfo.label}
          </span>
        </div>

        {/* Personalized Suitability Box */}
        <div
          className={`mt-4 rounded-xl p-3.5 ring-1 ring-inset ${eligibilityTone}`}
        >
          <p className="text-xs font-semibold">
            Profiline Göre Uygunluk:{" "}
            {eligibility?.label ?? listing.eligibilityLabel}
          </p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">
            {eligibility?.summary ?? listing.eligibilityNote}
          </p>
        </div>

        {/* Full Requirements List */}
        <div className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Başvuru Şartları ve Detaylar
          </h3>
          <ul className="mt-2.5 space-y-2">
            {listing.requirements.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-sm leading-relaxed text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Başvuru Kanalı:{" "}
            <span className="font-semibold text-slate-700">
              {listing.applicationChannel}
            </span>{" "}
            ({listing.employmentType})
          </p>
        </div>

        {/* Nitelik Kodu Sözlüğü */}
        <div className="mt-4 rounded-2xl border border-slate-200/85 bg-slate-50/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Nitelik Kodu Sözlüğü
              </h3>
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={codeQuery}
              onChange={(e) => setCodeQuery(e.target.value.replace(/\D/g, ""))}
              placeholder="Kod ara (ör. 6225)"
              aria-label="KPSS nitelik kodu ara"
              className="h-7.5 w-36 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {codeQuery.trim().length === 4 && (
            <div className="mt-2 rounded-xl bg-indigo-50/80 px-3 py-2 text-xs ring-1 ring-inset ring-indigo-600/15">
              {lookupResult ? (
                <p className="text-indigo-950">
                  <strong className="font-mono font-bold">
                    {lookupResult.code}
                  </strong>{" "}
                  — <strong>{lookupResult.title}:</strong>{" "}
                  {lookupResult.description}
                </p>
              ) : (
                <p className="text-slate-600">
                  <strong className="font-mono">{codeQuery}</strong> kodu hızlı
                  sözlükte bulunamadı; ÖSYM tercih kılavuzundan kontrol
                  edebilirsiniz.
                </p>
              )}
            </div>
          )}

          {qualificationCodes.length > 0 && (
            <ul className="mt-2.5 space-y-1.5">
              {qualificationCodes.map((entry) => (
                <li
                  key={entry.code}
                  className="flex items-start gap-2 rounded-xl bg-white px-2.5 py-2 text-xs ring-1 ring-inset ring-slate-200/70"
                >
                  <span className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-700">
                    {entry.code}
                  </span>
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-800">
                      {entry.title}
                    </span>
                    <span className="text-slate-500">
                      {" "}
                      — {entry.description}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Kısa Not Alanı (localStorage persisted) */}
        <div className="mt-4 rounded-2xl border border-slate-200/85 bg-slate-50/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="listing-personal-note"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              <StickyNote className="h-4 w-4 text-blue-600" />
              <span>Kişisel Notum</span>
            </label>
            <div className="flex items-center gap-2">
              {note.trim().length > 0 && (
                <>
                  <span className="text-[11px] font-medium text-emerald-700">
                    Tarayıcıda saklanıyor
                  </span>
                  <button
                    type="button"
                    onClick={() => onNoteChange(listing.id, "")}
                    className="text-[11px] font-semibold text-slate-500 hover:text-rose-600"
                  >
                    Temizle
                  </button>
                </>
              )}
            </div>
          </div>
          <textarea
            id="listing-personal-note"
            rows={2}
            value={note}
            onChange={(e) => onNoteChange(listing.id, e.target.value)}
            placeholder="Bu ilanla ilgili kısa notunuz (ör. başvuru yapıldı, belge bekleniyor)..."
            className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
        </div>

        {/* Evrak Kontrol Listesi (Per-listing, localStorage persisted) */}
        <div className="mt-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-blue-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Evrak Kontrol Listesi
              </h3>
            </div>
            <span className="text-xs font-semibold tabular-nums text-slate-600">
              {completedCount}/{checklistItems.length} hazır
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ul className="mt-3 space-y-1.5">
            {checklistItems.map((item) => {
              const checked = checkedSet.has(item.id);
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-inset ring-slate-200/75"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleItem(item.id)}
                    className="flex flex-1 items-center gap-2.5 text-left text-xs sm:text-sm"
                  >
                    <span
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        checked
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span
                      className={
                        checked
                          ? "text-slate-400 line-through"
                          : "font-medium text-slate-700"
                      }
                    >
                      {item.label}
                    </span>
                  </button>

                  {item.custom && (
                    <button
                      type="button"
                      onClick={() => removeCustomItem(item.id)}
                      aria-label={`${item.label} evrağını sil`}
                      className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <form onSubmit={handleAddDoc} className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={newDocLabel}
              onChange={(e) => setNewDocLabel(e.target.value)}
              placeholder="İlana özel evrak ekle (ör. Transkript)..."
              className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
            <button
              type="submit"
              disabled={!newDocLabel.trim()}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              Ekle
            </button>
          </form>
        </div>

        {/* Target URL small preview */}
        <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3">
          <div className="flex items-start gap-2">
            {displayTargetUrl ? (
              <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            ) : (
              <Link2Off className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-slate-500">
                Hedef Resmi Bağlantı
              </p>
              {displayTargetUrl ? (
                <p className="mt-0.5 break-all font-mono text-[11px] leading-relaxed text-slate-600">
                  {displayTargetUrl}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Bu ilan için geçerli bir resmi bağlantı bulunamadı.
                </p>
              )}
              {isSbbListing && (
                <p className="mt-1 text-[11px] text-slate-500">
                  SBB Kamu İlan detay bağlantıları doğrudan dış yönlendirmede
                  oturum hatası (404) verebildiği için ana portal açılır.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => onToggleReviewed(listing.id)}
            className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-colors sm:flex-none ${
              isReviewed
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Check className="h-4 w-4" />
            {isReviewed ? "İncelendi" : "İncelendi İşaretle"}
          </button>

          <button
            type="button"
            onClick={() => onToggleSaved(listing.id)}
            className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-colors sm:flex-none ${
              isSaved
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? "fill-amber-500 text-amber-600" : ""}`}
            />
            {isSaved ? "Kaydedildi" : "Kaydet"}
          </button>

          {isSbbListing ? (
            <>
              {sbbKod && (
                <button
                  type="button"
                  onClick={handleCopySbbKod}
                  className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-colors sm:flex-none ${
                    copiedKod
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {copiedKod ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copiedKod ? "Kopyalandı" : "Kodu Kopyala"}</span>
                </button>
              )}

              <a
                href={sbbPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 sm:w-auto"
              >
                <span>Portalı Aç</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </>
          ) : resolvedUrl ? (
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 sm:w-auto"
            >
              <span>İlana Git</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex h-10 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm font-semibold text-slate-400 sm:w-auto"
            >
              <Link2Off className="h-4 w-4" />
              <span>Resmi link yok</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
