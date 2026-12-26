import type { EducationLevel, KpssListing } from "@/data/mockListings";

export type WorkPreference =
  | "all"
  | "desk_admin"
  | "technical"
  | "field_security";

export interface UserProfile {
  educationLevel: EducationLevel;
  preferredCities: string[];
  workPreference: WorkPreference;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  educationLevel: "Ortaöğretim",
  preferredCities: [],
  workPreference: "all",
};

export const WORK_PREFERENCE_OPTIONS: {
  value: WorkPreference;
  label: string;
  description: string;
}[] = [
  {
    value: "all",
    label: "Tüm kadrolar",
    description: "Masa başı, teknik ve saha ilanlarının tamamı uygun sayılır.",
  },
  {
    value: "desk_admin",
    label: "Sadece masa başı / idari kadrolar",
    description: "Büro personeli, memur, katip, uzman yardımcısı ve idari roller.",
  },
  {
    value: "technical",
    label: "Teknik / mühendislik ve bilişim",
    description: "Mühendis, bilişim personeli, tekniker ve teknisyen kadroları.",
  },
  {
    value: "field_security",
    label: "Saha, güvenlik, destek ve sağlık",
    description: "Koruma/güvenlik, şoför, destek personeli, sağlık ve işçi alımları.",
  },
];

export type ComputedEligibilityStatus =
  | "tam_uygun"
  | "sartli_uygun"
  | "uyumsuz"
  | "bilgi";

export interface ComputedEligibility {
  status: ComputedEligibilityStatus;
  label: string;
  summary: string;
  score: number; // higher = better match for sorting
  workCategory: Exclude<WorkPreference, "all">;
}

function trLower(value: string): string {
  return value.toLocaleLowerCase("tr-TR");
}

export function classifyWorkCategory(
  listing: Pick<KpssListing, "position" | "departmentDetail" | "employmentType">
): Exclude<WorkPreference, "all"> {
  const text = trLower(
    `${listing.position} ${listing.departmentDetail} ${listing.employmentType}`
  );

  if (
    text.includes("temizlik") ||
    text.includes("destek personeli") ||
    text.includes("şoför") ||
    text.includes("koruma ve güvenlik") ||
    text.includes("güvenlik görevli") ||
    text.includes("orman muhafaza") ||
    text.includes("tren teşkil") ||
    text.includes("sürekli işçi") ||
    text.includes("işçi") ||
    text.includes("gemi adamı") ||
    text.includes("sözleşmeli er") ||
    text.includes("uzman erbaş") ||
    text.includes("muvazzaf subay") ||
    text.includes("pilot sınıfı") ||
    text.includes("sağlık teknikeri") ||
    text.includes("hemşire") ||
    text.includes("bakım")
  ) {
    return "field_security";
  }

  if (
    text.includes("mühendis") ||
    text.includes("bilişim") ||
    text.includes("yazılım") ||
    text.includes("programcı") ||
    text.includes("tekniker") ||
    text.includes("teknisyen") ||
    text.includes("harita") ||
    text.includes("mimar") ||
    text.includes("hava trafik")
  ) {
    return "technical";
  }

  return "desk_admin";
}

function isMultiLevelGeneralAnnouncement(listing: KpssListing): boolean {
  const lower = trLower(`${listing.position} ${listing.departmentDetail}`);
  return (
    lower.includes("bazı kamu kurum ve kuruluşlarının") ||
    (listing.institution === "ÖSYM" &&
      !lower.includes("ortaöğretim") &&
      !lower.includes("ön lisans") &&
      !lower.includes("önlisans") &&
      !lower.includes("lisans"))
  );
}

function isInformationalNotice(listing: KpssListing): boolean {
  const lower = trLower(listing.position);
  return (
    lower.includes("sonuçları açıklandı") ||
    lower.includes("cevap kâğıtları") ||
    lower.includes("branş bazında")
  );
}

/**
 * Evaluates how well a listing matches the user's saved KPSS profile.
 */
export function evaluateListingEligibility(
  listing: KpssListing,
  profile: UserProfile
): ComputedEligibility {
  const workCategory = classifyWorkCategory(listing);

  if (isInformationalNotice(listing)) {
    return {
      status: "bilgi",
      label: "Duyuru",
      summary: "ÖSYM sınav sonucu veya sıralama bilgilendirmesi.",
      score: 15,
      workCategory,
    };
  }

  const multiLevel = isMultiLevelGeneralAnnouncement(listing);
  const levelMatches =
    multiLevel || listing.educationLevel === profile.educationLevel;

  if (!levelMatches) {
    return {
      status: "uyumsuz",
      label: "Düzey Uyumsuz",
      summary: `${listing.educationLevel} düzeyi istiyor (profiliniz: ${profile.educationLevel}).`,
      score: 10,
      workCategory,
    };
  }

  if (
    profile.workPreference !== "all" &&
    profile.workPreference !== workCategory
  ) {
    const labelMap: Record<Exclude<WorkPreference, "all">, string> = {
      desk_admin: "Masa Başı Dışı",
      technical: "Teknik Dışı",
      field_security: "Saha Dışı",
    };
    const reasonMap: Record<Exclude<WorkPreference, "all">, string> = {
      desk_admin:
        "Saha, destek veya teknik kadro — masa başı tercihiniz dışında.",
      technical: "İdari veya saha kadrosu — teknik tercihiniz dışında.",
      field_security:
        "Masa başı/idari kadro — saha ve destek tercihiniz dışında.",
    };
    return {
      status: "uyumsuz",
      label: labelMap[profile.workPreference],
      summary: reasonMap[profile.workPreference],
      score: 25,
      workCategory,
    };
  }

  const hasCityFilter = profile.preferredCities.length > 0;
  const isTurkeyWide = listing.city === "Türkiye Geneli";
  const isPreferredCity =
    hasCityFilter && profile.preferredCities.includes(listing.city);

  if (hasCityFilter && !isPreferredCity && !isTurkeyWide) {
    return {
      status: "sartli_uygun",
      label: "Farklı Şehir",
      summary: `${listing.educationLevel} düzeyine uygun ancak öncelikli şehir listenizde değil.`,
      score: 55,
      workCategory,
    };
  }

  if (
    listing.eligibility === "kontrol_et" ||
    listing.eligibility === "sartli_uygun" ||
    listing.hasInterview
  ) {
    const cityNote = isPreferredCity
      ? `${listing.city} tercihinizle uyumlu; `
      : "";
    return {
      status: "sartli_uygun",
      label: "Şartlı Uygun",
      summary: `${cityNote}${listing.eligibilityNote}`,
      score: isPreferredCity ? 82 : 75,
      workCategory,
    };
  }

  const positiveSummary = isPreferredCity
    ? `Profiliniz ve öncelikli şehriniz (${listing.city}) ile tam uyumlu.`
    : multiLevel
      ? `${profile.educationLevel} dahil merkezi KPSS yerleştirme duyurusu.`
      : `${profile.educationLevel} profiliniz ve çalışma tercihinizle tam uyumlu.`;

  return {
    status: "tam_uygun",
    label: "Tam Uygun",
    summary: positiveSummary,
    score: isPreferredCity ? 100 : 92,
    workCategory,
  };
}
