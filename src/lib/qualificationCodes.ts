import type { KpssListing } from "@/data/mockListings";

export interface QualificationCodeEntry {
  code: string;
  title: string;
  description: string;
  inferred?: boolean;
}

export const QUALIFICATION_CODE_DICTIONARY: Record<
  string,
  Omit<QualificationCodeEntry, "code" | "inferred">
> = {
  "2001": {
    title: "Ortaöğretim Genel",
    description: "Herhangi bir ortaöğretim (lise ve dengi) kurumundan mezun olmak.",
  },
  "2023": {
    title: "Elektrik-Elektronik (Lise)",
    description:
      "Meslek liselerinin Elektrik-Elektronik Teknolojisi alanından mezun olmak.",
  },
  "3001": {
    title: "Önlisans Genel",
    description: "Herhangi bir önlisans programından mezun olmak.",
  },
  "3005": {
    title: "Adalet (Önlisans)",
    description: "Adalet önlisans programından mezun olmak.",
  },
  "3047": {
    title: "Tıbbi Görüntüleme (Önlisans)",
    description: "Tıbbi Görüntüleme Teknikleri (Radyoloji) önlisans mezunu olmak.",
  },
  "3053": {
    title: "Tıbbi Laboratuvar (Önlisans)",
    description: "Tıbbi Laboratuvar Teknikleri önlisans programından mezun olmak.",
  },
  "3163": {
    title: "Ormancılık (Önlisans)",
    description: "Ormancılık ve Orman Ürünleri önlisans programından mezun olmak.",
  },
  "3179": {
    title: "Büro Yönetimi (Önlisans)",
    description:
      "Büro Yönetimi ve Yönetici Asistanlığı önlisans programından mezun olmak.",
  },
  "3293": {
    title: "Harita ve Kadastro (Önlisans)",
    description: "Harita ve Kadastro / Tapu Kadastro önlisans mezunu olmak.",
  },
  "4001": {
    title: "Lisans Genel",
    description: "Herhangi bir lisans programından mezun olmak.",
  },
  "4421": {
    title: "İktisat / Ekonomi (Lisans)",
    description: "Ekonomi veya İktisat lisans programlarından mezun olmak.",
  },
  "4431": {
    title: "İşletme (Lisans)",
    description: "İşletme lisans programından mezun olmak.",
  },
  "4459": {
    title: "Maliye (Lisans)",
    description: "Maliye lisans programından mezun olmak.",
  },
  "4503": {
    title: "Kamu Yönetimi (Lisans)",
    description:
      "Kamu Yönetimi veya Siyaset Bilimi ve Kamu Yönetimi lisans mezunu olmak.",
  },
  "4531": {
    title: "Bilgisayar / Yazılım Müh.",
    description:
      "Bilgisayar Mühendisliği veya Yazılım Mühendisliği lisans mezunu olmak.",
  },
  "4669": {
    title: "İnşaat Mühendisliği",
    description: "İnşaat Mühendisliği lisans programından mezun olmak.",
  },
  "6225": {
    title: "Bilgisayar İşletmeni Sertifikası",
    description:
      "M.E.B. onaylı bilgisayar işletmeni sertifikasına sahip olmak veya okulda bilgisayar dersi almış olmak.",
  },
  "6506": {
    title: "B Sınıfı Sürücü Belgesi",
    description: "B sınıfı sürücü belgesine sahip olmak.",
  },
  "6514": {
    title: "C Sınıfı Sürücü Belgesi",
    description: "C sınıfı ağır vasıta sürücü belgesine sahip olmak.",
  },
  "6518": {
    title: "CE Sınıfı Sürücü Belgesi",
    description: "CE sınıfı sürücü belgesine sahip olmak.",
  },
  "6551": {
    title: "Özel Güvenlik Kimlik Kartı",
    description:
      "5188 sayılı Kanun kapsamında geçerli özel güvenlik görevlisi kimlik kartına sahip olmak.",
  },
  "7225": {
    title: "Güvenlik Soruşturması",
    description: "Güvenlik tahkikatının olumlu sonuçlanması.",
  },
  "7257": {
    title: "Arazi ve Seyahat Uygunluğu",
    description: "Seyahat etmeye ve arazide çalışmaya elverişli olmak.",
  },
  "7300": {
    title: "Vardiyalı Çalışma",
    description: "Vardiyalı veya nöbet usulü çalışmaya engel durumu olmamak.",
  },
  "7361": {
    title: "YDS En Az D Düzeyi (60+)",
    description:
      "Son 5 yıl içinde YDS'den en az D düzeyinde (60+) veya eşdeğer puan almış olmak.",
  },
  "7362": {
    title: "YDS En Az C Düzeyi (70+)",
    description:
      "Son 5 yıl içinde YDS'den en az C düzeyinde (70+) veya eşdeğer puan almış olmak.",
  },
};

export function lookupQualificationCode(
  rawCode: string
): QualificationCodeEntry | null {
  const code = rawCode.trim();
  const entry = QUALIFICATION_CODE_DICTIONARY[code];
  if (!entry) return null;
  return { code, ...entry };
}

/**
 * İlan metninde açıkça geçen veya kadro/şartlara göre ilgili KPSS nitelik kodlarını otomatik yakalar.
 */
export function extractQualificationCodes(
  listing: KpssListing
): QualificationCodeEntry[] {
  const fullText = [
    listing.position,
    listing.departmentDetail,
    listing.eligibilityNote,
    ...listing.requirements,
  ].join(" ");
  const lower = fullText.toLocaleLowerCase("tr-TR");

  const found = new Map<string, QualificationCodeEntry>();

  // 1. Metinde açıkça geçen 4 haneli KPSS nitelik kodlarını yakala
  const explicitMatches = fullText.matchAll(/\b([2-7]\d{3})\b/g);
  for (const match of explicitMatches) {
    const code = match[1];
    const entry = QUALIFICATION_CODE_DICTIONARY[code];
    if (entry && !found.has(code)) {
      found.set(code, { code, ...entry, inferred: false });
    }
  }

  const addInferred = (code: string) => {
    if (found.has(code)) return;
    const entry = QUALIFICATION_CODE_DICTIONARY[code];
    if (entry) {
      found.set(code, { code, ...entry, inferred: true });
    }
  };

  // 2. Öğrenim düzeyine göre temel nitelik kodu
  if (listing.educationLevel === "Ortaöğretim") addInferred("2001");
  else if (listing.educationLevel === "Önlisans") addInferred("3001");
  else if (listing.educationLevel === "Lisans") addInferred("4001");

  // 3. Kadro ve şart anahtar kelimelerine göre yaygın nitelik kodları
  if (lower.includes("bilgisayar sertifika") || lower.includes("klavye") || lower.includes("zabıt")) {
    addInferred("6225");
  }
  if (lower.includes("özel güvenlik") || lower.includes("5188") || lower.includes("koruma ve güvenlik")) {
    addInferred("6551");
  }
  if (lower.includes("ce sınıfı")) {
    addInferred("6518");
  } else if (lower.includes("şoför") || lower.includes("sürücü belgesi")) {
    addInferred("6514");
  }
  if (lower.includes("yds") && (lower.includes("c düzeyi") || lower.includes("70"))) {
    addInferred("7362");
  } else if (lower.includes("yds")) {
    addInferred("7361");
  }
  if (lower.includes("vardiyalı") || lower.includes("nöbet")) {
    addInferred("7300");
  }
  if (lower.includes("arazi") || lower.includes("seyahat")) {
    addInferred("7257");
  }
  if (lower.includes("elektrik-elektronik") && listing.educationLevel === "Ortaöğretim") {
    addInferred("2023");
  }
  if (lower.includes("adalet") && listing.educationLevel === "Önlisans") {
    addInferred("3005");
  }
  if (lower.includes("büro yönetimi") && listing.educationLevel === "Önlisans") {
    addInferred("3179");
  }
  if (lower.includes("ormancılık") || lower.includes("orman muhafaza")) {
    addInferred("3163");
  }
  if (lower.includes("harita") || lower.includes("tapu kadastro")) {
    addInferred("3293");
  }
  if (lower.includes("radyoloji") || lower.includes("tıbbi görüntüleme")) {
    addInferred("3047");
  }
  if (lower.includes("tıbbi laboratuvar")) {
    addInferred("3053");
  }
  if (lower.includes("bilgisayar mühendis") || lower.includes("bilişim personeli")) {
    addInferred("4531");
  }
  if (lower.includes("inşaat mühendis")) {
    addInferred("4669");
  }
  if (lower.includes("maliye") && listing.educationLevel === "Lisans") {
    addInferred("4459");
  }
  if (lower.includes("kamu yönetimi")) {
    addInferred("4503");
  }

  return Array.from(found.values()).slice(0, 5);
}
