"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Check,
  GraduationCap,
  MapPin,
  Plus,
  RotateCcw,
  User,
  X,
} from "lucide-react";
import { EDUCATION_LEVELS, type EducationLevel } from "@/data/mockListings";
import {
  DEFAULT_USER_PROFILE,
  WORK_PREFERENCE_OPTIONS,
  type UserProfile,
  type WorkPreference,
} from "@/lib/eligibility";

const POPULAR_CITIES = [
  "Ankara",
  "İstanbul",
  "İzmir",
  "Bursa",
  "Antalya",
  "Konya",
  "Adana",
  "Eskişehir",
];

interface ProfileModalProps {
  profile: UserProfile;
  availableCities: string[];
  onSave: (next: UserProfile) => void;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  availableCities,
  onSave,
  onClose,
}: ProfileModalProps) {
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    profile.educationLevel
  );
  const [preferredCities, setPreferredCities] = useState<string[]>(
    profile.preferredCities
  );
  const [workPreference, setWorkPreference] = useState<WorkPreference>(
    profile.workPreference
  );
  const [cityToAdd, setCityToAdd] = useState("");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const selectableCities = useMemo(() => {
    const combined = new Set<string>([
      ...POPULAR_CITIES,
      ...availableCities.filter((city) => city !== "Türkiye Geneli"),
    ]);
    return Array.from(combined)
      .filter((city) => !preferredCities.includes(city))
      .sort((a, b) => a.localeCompare(b, "tr"));
  }, [availableCities, preferredCities]);

  const toggleCity = (city: string) => {
    setPreferredCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  };

  const handleAddCity = (city: string) => {
    if (!city || preferredCities.includes(city)) return;
    setPreferredCities((prev) => [...prev, city]);
    setCityToAdd("");
  };

  const handleReset = () => {
    setEducationLevel(DEFAULT_USER_PROFILE.educationLevel);
    setPreferredCities(DEFAULT_USER_PROFILE.preferredCities);
    setWorkPreference(DEFAULT_USER_PROFILE.workPreference);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave({
      educationLevel,
      preferredCities,
      workPreference,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-600/15">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="profile-modal-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Kişisel KPSS Profilim
              </h2>
              <p className="text-xs text-slate-500">
                İlanlardaki uygunluk rozetleri bu tercihlere göre otomatik
                hesaplanır.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Profil penceresini kapat"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* 1. KPSS Düzeyi */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <GraduationCap className="h-4 w-4 text-blue-600" />
              <span>KPSS Düzeyim</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {EDUCATION_LEVELS.map((level) => {
                const selected = educationLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setEducationLevel(level)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                    <span>{level}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Öncelikli Şehirler */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span>Öncelikli Şehirler</span>
              </label>
              {preferredCities.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPreferredCities([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                >
                  Temizle ({preferredCities.length})
                </button>
              )}
            </div>

            <p className="mb-2.5 text-xs text-slate-500">
              Boş bırakırsanız tüm şehirler uygun kabul edilir. Seçtiğiniz
              şehirler ve Türkiye Geneli ilanlar önceliklendirilir.
            </p>

            {/* Quick popular cities */}
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_CITIES.map((city) => {
                const selected = preferredCities.includes(city);
                return (
                  <button
                    key={city}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCity(city)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                      selected
                        ? "border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600/20"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    {city}
                  </button>
                );
              })}
            </div>

            {/* Extra selected cities outside POPULAR_CITIES */}
            {preferredCities.some((city) => !POPULAR_CITIES.includes(city)) && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {preferredCities
                  .filter((city) => !POPULAR_CITIES.includes(city))
                  .map((city) => (
                    <span
                      key={city}
                      className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      {city}
                      <button
                        type="button"
                        onClick={() => toggleCity(city)}
                        aria-label={`${city} şehrini kaldır`}
                        className="rounded-full p-0.5 hover:bg-white/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
              </div>
            )}

            {/* Add any other city */}
            {selectableCities.length > 0 && (
              <div className="mt-2.5 flex gap-2">
                <select
                  aria-label="Başka şehir ekle"
                  value={cityToAdd}
                  onChange={(e) => setCityToAdd(e.target.value)}
                  className="h-9 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
                >
                  <option value="">Başka bir şehir ekle...</option>
                  {selectableCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!cityToAdd}
                  onClick={() => handleAddCity(cityToAdd)}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ekle
                </button>
              </div>
            )}
          </div>

          {/* 3. Çalışma Tipi Tercihi */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Briefcase className="h-4 w-4 text-blue-600" />
              <span>Çalışma Tipi Tercihi</span>
            </label>
            <div className="space-y-2">
              {WORK_PREFERENCE_OPTIONS.map((option) => {
                const selected = workPreference === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setWorkPreference(option.value)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? "border-blue-600 bg-blue-50/60 ring-1 ring-blue-600/15"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {selected && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {option.label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Varsayılana Dön
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="h-10 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              Kaydet
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
