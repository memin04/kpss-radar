#!/usr/bin/env node

/**
 * kpss-radar — Gerçek KPSS & Kamu Alımı Veri Çekme Scripti
 *
 * Harici kurulum gerektirmeden yerleşik Node.js modülleriyle (fetch, crypto, fs) çalışır.
 * Kaynaklar:
 *   1. ÖSYM Resmi Duyurular (https://www.osym.gov.tr/Duyurular/Index)
 *   2. Kariyer Kapısı Resmi RSS (https://kariyerkapisi.gov.tr/RSS)
 *   3. T.C. SBB Kamu İlan Portalı (https://kamuilan.sbb.gov.tr/)
 *
 * Çekilen ilanları URL + başlık tabanlı SHA-256 hash ile tekilleştirerek
 * src/data/listings.json dosyasına kaydeder.
 */

import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, "..", "src", "data", "listings.json");

const REQUEST_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) kpss-radar/1.0",
  "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.5",
};

const FETCH_TIMEOUT_MS = 18_000;

const TURKISH_MONTHS = {
  ocak: 1,
  oca: 1,
  şubat: 2,
  subat: 2,
  şub: 2,
  mart: 3,
  mar: 3,
  nisan: 4,
  nis: 4,
  mayıs: 5,
  mayis: 5,
  may: 5,
  haziran: 6,
  haz: 6,
  temmuz: 7,
  tem: 7,
  ağustos: 8,
  agustos: 8,
  ağu: 8,
  eylül: 9,
  eylul: 9,
  eyl: 9,
  ekim: 10,
  eki: 10,
  kasım: 11,
  kasim: 11,
  kas: 11,
  aralık: 12,
  aralik: 12,
  ara: 12,
};

const TURKISH_PROVINCES = [
  "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Aksaray", "Amasya", "Ankara",
  "Antalya", "Ardahan", "Artvin", "Aydın", "Balıkesir", "Bartın", "Batman",
  "Bayburt", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa",
  "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Düzce", "Edirne",
  "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun",
  "Gümüşhane", "Hakkari", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir",
  "Kahramanmaraş", "Karabük", "Karaman", "Kars", "Kastamonu", "Kayseri",
  "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya",
  "Malatya", "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde",
  "Ordu", "Osmaniye", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas",
  "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Uşak",
  "Van", "Yalova", "Yozgat", "Zonguldak",
];

const INSTITUTION_CITY_HINTS = [
  ["boğaziçi", "İstanbul"],
  ["yıldız teknik", "İstanbul"],
  ["marmara üniversite", "İstanbul"],
  ["mimar sinan", "İstanbul"],
  ["cerrahpaşa", "İstanbul"],
  ["galatasaray üniversite", "İstanbul"],
  ["hacettepe", "Ankara"],
  ["orta doğu teknik", "Ankara"],
  ["odtü", "Ankara"],
  ["gazi üniversite", "Ankara"],
  ["yıldırım beyazıt", "Ankara"],
  ["hacı bayram veli", "Ankara"],
  ["ege üniversite", "İzmir"],
  ["dokuz eylül", "İzmir"],
  ["katip çelebi", "İzmir"],
  ["bakırçay", "İzmir"],
  ["atatürk üniversite", "Erzurum"],
  ["çukurova", "Adana"],
  ["uludağ", "Bursa"],
  ["akdeniz üniversite", "Antalya"],
  ["selçuk üniversite", "Konya"],
  ["necmettin erbakan", "Konya"],
  ["erciyes", "Kayseri"],
  ["karadeniz teknik", "Trabzon"],
  ["ondokuz mayıs", "Samsun"],
  ["fırat üniversite", "Elazığ"],
  ["inönü üniversite", "Malatya"],
  ["pamukkale", "Denizli"],
  ["anadolu üniversite", "Eskişehir"],
  ["osmangazi", "Eskişehir"],
  ["gebze teknik", "Kocaeli"],
  ["süleyman demirel", "Isparta"],
  ["trakya üniversite", "Edirne"],
  ["namık kemal", "Tekirdağ"],
  ["celal bayar", "Manisa"],
  ["adnan menderes", "Aydın"],
  ["sıtkı koçman", "Muğla"],
  ["dicle üniversite", "Diyarbakır"],
  ["harran", "Şanlıurfa"],
  ["yüzüncü yıl", "Van"],
  ["kafkas üniversite", "Kars"],
  ["cumhuriyet üniversite", "Sivas"],
  ["gaziosmanpaşa", "Tokat"],
  ["hitit", "Çorum"],
  ["kocatepe", "Afyonkarahisar"],
  ["dumlupınar", "Kütahya"],
  ["bülent ecevit", "Zonguldak"],
  ["abant izzet baysal", "Bolu"],
  ["recep tayyip erdoğan", "Rize"],
  ["mustafa kemal", "Hatay"],
  ["sütçü imam", "Kahramanmaraş"],
  ["artuklu", "Mardin"],
  ["bozok", "Yozgat"],
  ["ahi evran", "Kırşehir"],
  ["ömer halisdemir", "Niğde"],
  ["kamil", "Karaman"],
  ["alanya", "Antalya"],
  ["iskenderun", "Hatay"],
  ["bandırma", "Balıkesir"],
  ["tarsus", "Mersin"],
];

const KEEP_UPPERCASE_WORDS = new Set([
  "KPSS", "EKPSS", "ÖSYM", "T.C.", "TC", "4/B", "4B", "A.Ş.", "AŞ", "KİT",
  "SGK", "DSİ", "TÜİK", "TCDD", "İŞKUR", "MEB", "GSB", "GİB", "TSE", "KGM",
  "DHMİ", "AFAD", "YÖK", "YDS", "DHBT", "ÖABT", "RTÜK", "BDDK", "SPK", "EPDK",
  "KVKK", "BTK", "TÜBİTAK", "OGM", "DKMP", "MSB", "TSK", "JGK", "EGM", "TRT",
  "PTT", "TİKA", "AFAD", "KYK", "İİBF", "AR-GE", "BT", "IT",
]);

const LOWERCASE_CONJUNCTIONS = new Set([
  "ve", "ile", "veya", "için", "de", "da", "mi", "mı", "mu", "mü", "den", "dan",
]);

const ACCENT_PALETTE = [
  "blue",
  "emerald",
  "indigo",
  "amber",
  "rose",
  "teal",
  "violet",
  "slate",
];

function decodeHtmlEntities(input) {
  if (!input) return "";
  const named = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&nbsp;": " ",
    "&ndash;": "-",
    "&mdash;": "-",
    "&rsquo;": "'",
    "&lsquo;": "'",
    "&rdquo;": '"',
    "&ldquo;": '"',
  };

  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(
      /&(?:amp|lt|gt|quot|#39|apos|nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo);/g,
      (entity) => named[entity] ?? entity
    )
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function trLower(str) {
  return (str ?? "").toLocaleLowerCase("tr-TR");
}

function trUpper(str) {
  return (str ?? "").toLocaleUpperCase("tr-TR");
}

function toTurkishTitleCase(text) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";

  const words = cleaned.split(" ");
  return words
    .map((word, index) => {
      // Preserve punctuation wrapper while normalizing core token
      const match = word.match(/^([("'[\[]*)([^)"'\]]+)([)"'\],.:;]*)$/);
      if (!match) return word;
      const [, prefix, core, suffix] = match;
      const upperCore = trUpper(core);

      if (KEEP_UPPERCASE_WORDS.has(upperCore)) {
        return `${prefix}${upperCore}${suffix}`;
      }
      if (/^kpss[-/]?\d{4}/i.test(core)) {
        return `${prefix}${upperCore}${suffix}`;
      }
      if (/^\d/.test(core)) {
        return `${prefix}${core}${suffix}`;
      }

      const lowerCore = trLower(core);
      if (index > 0 && LOWERCASE_CONJUNCTIONS.has(lowerCore)) {
        return `${prefix}${lowerCore}${suffix}`;
      }

      // Handle hyphenated/slashed compounds like "Elektrik-Elektronik" or "4/B"
      const formatted = lowerCore
        .split(/([-/'’])/)
        .map((part) => {
          if (part === "-" || part === "/" || part === "'" || part === "’" || !part) {
            return part;
          }
          const upperPart = trUpper(part);
          if (KEEP_UPPERCASE_WORDS.has(upperPart)) return upperPart;
          return trUpper(part[0]) + part.slice(1);
        })
        .join("");

      return `${prefix}${formatted}${suffix}`;
    })
    .join(" ");
}

function getIstanbulDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

function toIsoDate(year, month, day) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseTurkishMonth(monthText) {
  const key = trLower(monthText).replace(/[^a-zçğıöşü]/g, "");
  return TURKISH_MONTHS[key] ?? null;
}

function parseDayMonthWithYear(dayStr, monthStr, referenceDate) {
  const day = Number.parseInt(dayStr, 10);
  const month = parseTurkishMonth(monthStr);
  if (!Number.isFinite(day) || !month) return null;

  const refYear = Number.parseInt(referenceDate.slice(0, 4), 10);
  const refMonth = Number.parseInt(referenceDate.slice(5, 7), 10);

  let year = refYear;
  // Year-boundary handling: e.g. in December, Jan-May belong to next year
  if (refMonth >= 11 && month <= 5) {
    year = refYear + 1;
  } else if (refMonth <= 2 && month >= 11) {
    year = refYear - 1;
  }

  return toIsoDate(year, month, day);
}

function daysBetweenIso(fromIso, toIso) {
  const [y1, m1, d1] = fromIso.split("-").map(Number);
  const [y2, m2, d2] = toIso.split("-").map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

const SOURCE_ROOTS = {
  osym: "https://www.osym.gov.tr",
  kariyerKapisi: "https://kariyerkapisi.gov.tr",
  sbbKamuIlan: "https://kamuilan.sbb.gov.tr",
};

/**
 * Göreceli veya eksik URL'yi verilen kaynak kök domainine göre tam https:// URL'sine çevirir.
 */
function resolveOfficialUrl(rawHref, baseOrigin) {
  if (typeof rawHref !== "string") return "";
  const cleaned = rawHref
    .replace(/&amp;/gi, "&")
    .replace(/[\r\n\t]+/g, "")
    .trim();

  if (
    !cleaned ||
    cleaned === "#" ||
    /^(?:javascript|data|mailto|tel):/i.test(cleaned)
  ) {
    return "";
  }

  try {
    const resolved = cleaned.startsWith("//")
      ? new URL(`https:${cleaned}`)
      : /^https?:\/\//i.test(cleaned)
        ? new URL(cleaned)
        : new URL(cleaned, `${baseOrigin}/`);

    if (resolved.protocol !== "https:" && resolved.protocol !== "http:") {
      return "";
    }
    if (resolved.protocol === "http:") {
      resolved.protocol = "https:";
    }
    return resolved.toString();
  } catch {
    return "";
  }
}

/**
 * URL + Başlık bazlı deterministik SHA-256 tekilleştirme anahtarı.
 * SBB Kamu İlan'daki oturum bazlı dinamik `kod` parametresini normalleştirerek
 * aynı ilanın farklı çalıştırmalarda tekrar eklenmesini önler.
 */
function canonicalizeUrlForHash(url) {
  const trimmed = (url ?? "").trim();
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.hostname.toLowerCase() === "kamuilan.sbb.gov.tr" &&
      parsed.pathname.toLowerCase().includes("ilandetay.aspx")
    ) {
      parsed.searchParams.delete("kod");
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}${parsed.search}`.toLowerCase();
  } catch {
    return trimmed.replace(/\/+$/, "").toLowerCase();
  }
}

function computeListingHash(url, title) {
  const normalizedUrl = canonicalizeUrlForHash(url);
  const normalizedTitle = trLower(title).replace(/\s+/g, " ").trim();
  return crypto
    .createHash("sha256")
    .update(`${normalizedUrl}||${normalizedTitle}`)
    .digest("hex")
    .slice(0, 16);
}

function pickInstitutionShort(institution) {
  const lower = trLower(institution);
  if (lower.includes("ölçme, seçme") || lower === "ösym") return "ÖSYM";
  if (lower.includes("sağlık bakanlığı")) return "SB";
  if (lower.includes("adalet bakanlığı")) return "AB";
  if (lower.includes("milli eğitim")) return "MEB";
  if (lower.includes("tarım ve orman")) return "TOB";
  if (lower.includes("gelir idaresi")) return "GİB";
  if (lower.includes("sosyal güvenlik")) return "SGK";
  if (lower.includes("gençlik ve spor")) return "GSB";
  if (lower.includes("içişleri bakanlığı")) return "İB";
  if (lower.includes("kültür ve turizm")) return "KTB";
  if (lower.includes("milli savunma bakanlığı")) return "MSB";
  if (lower.includes("devlet hava meydanları")) return "DHMİ";
  if (lower.includes("devlet su işleri")) return "DSİ";
  if (lower.includes("orman genel")) return "OGM";
  if (lower.includes("diyanet")) return "DİB";
  if (lower.includes("devlet arşivleri")) return "DAB";
  if (lower.includes("çevre, şehircilik")) return "ÇŞİB";
  if (lower.includes("karayolları")) return "KGM";
  if (lower.includes("tcdd")) return "TCDD";
  if (lower.includes("işkur")) return "İŞKUR";

  const tokens = institution
    .split(/\s+/)
    .filter(
      (t) =>
        t.length > 1 &&
        !LOWERCASE_CONJUNCTIONS.has(trLower(t)) &&
        trLower(t) !== "t.c." &&
        trLower(t) !== "rektörlüğü" &&
        trLower(t) !== "genel" &&
        trLower(t) !== "müdürlüğü"
    );

  const initials = tokens
    .slice(0, 3)
    .map((t) => trUpper(t[0]))
    .join("");
  return initials || "KM";
}

function pickAccent(institution) {
  const hashNum = crypto
    .createHash("md5")
    .update(trLower(institution))
    .digest()[0];
  return ACCENT_PALETTE[hashNum % ACCENT_PALETTE.length];
}

function inferCity(institution, title) {
  const combined = trLower(`${institution} ${title}`);

  if (
    combined.includes("taşra teşkilatı") ||
    combined.includes("bazı kamu kurum") ||
    combined.includes("türkiye geneli")
  ) {
    return "Türkiye Geneli";
  }

  for (const [hint, city] of INSTITUTION_CITY_HINTS) {
    if (combined.includes(hint)) return city;
  }

  for (const province of TURKISH_PROVINCES) {
    const pLower = trLower(province);
    const regex = new RegExp(`(^|[^a-zçğıöşü])${pLower}([^a-zçğıöşü]|$)`, "i");
    if (regex.test(combined)) {
      return province;
    }
  }

  if (
    combined.includes("merkez teşkilat") ||
    combined.includes("devlet arşivleri") ||
    combined.includes("diyanet işleri başkanlığı")
  ) {
    return "Ankara";
  }

  return "Türkiye Geneli";
}

function inferQuota(text) {
  // Avoid catching years like 2026 or 4/B
  const sanitized = text.replace(/\b20[2-3]\d(?:\/\d+)?\b/g, " ").replace(/4\s*\/\s*b/gi, " ");
  const patterns = [
    /\b(\d{1,2}\.\d{3})\s*(?:adet\s+)?(?:sürekli|sözleşmeli|personel|işçi|memur|uzman|denetçi|kontrolör|destek|koruma|bilişim|mühendis|tekniker|muhasebeci|gemi|stajyer)/i,
    /\b(\d{1,5})\s*(?:adet\s+)?(?:sürekli|sözleşmeli|personel|işçi|memur|uzman|denetçi|kontrolör|destek|koruma|bilişim|mühendis|tekniker|muhasebeci|gemi|stajyer|kadro|pozisyon)/i,
    /^(\d{1,5})\s+[a-zçğıöşü]/i,
  ];

  for (const pattern of patterns) {
    const match = sanitized.match(pattern);
    if (match?.[1]) {
      const value = Number.parseInt(match[1].replace(/\./g, ""), 10);
      if (Number.isFinite(value) && value > 0 && value < 200_000) {
        return value;
      }
    }
  }
  return null;
}

function inferEducationLevel(text) {
  const lower = trLower(text);

  if (
    lower.includes("ortaöğretim") ||
    lower.includes("lise") ||
    lower.includes("destek personeli") ||
    lower.includes("sürekli işçi") ||
    lower.includes("işçi alım") ||
    lower.includes("şoför") ||
    lower.includes("temizlik") ||
    lower.includes("koruma ve güvenlik") ||
    lower.includes("sözleşmeli er") ||
    lower.includes("uzman erbaş")
  ) {
    return "Ortaöğretim";
  }

  if (
    lower.includes("ön lisans") ||
    lower.includes("önlisans") ||
    lower.includes("tekniker") ||
    lower.includes("zabıt") ||
    lower.includes("gemi adamı") ||
    lower.includes("büro personeli") ||
    lower.includes("stajyer ve asistan")
  ) {
    return "Önlisans";
  }

  return "Lisans";
}

function inferEmploymentType(text, category = "") {
  const lower = trLower(`${text} ${category}`);
  if (lower.includes("işçi") || lower.includes("sürekli işçi")) {
    return "Kamu İşçisi";
  }
  if (
    lower.includes("uzman yardımc") ||
    lower.includes("denetçi") ||
    lower.includes("müfettiş") ||
    lower.includes("kontrolör") ||
    lower.includes("memur") ||
    lower.includes("kpss-20") ||
    lower.includes("yerleştirme")
  ) {
    return "657 Kadrolu";
  }
  return "4/B Sözleşmeli";
}

function inferKpssMeta(educationLevel, text) {
  const lower = trLower(text);
  if (
    lower.includes("uzman yardımc") ||
    lower.includes("denetçi") ||
    lower.includes("müfettiş") ||
    lower.includes("kontrolör")
  ) {
    return { kpssScoreType: "KPSS A Grubu", hasInterview: true };
  }
  if (lower.includes("bilişim personeli")) {
    return { kpssScoreType: "KPSS P3 + YDS", hasInterview: true };
  }
  if (lower.includes("subay") || lower.includes("erbaş") || lower.includes("sözleşmeli er")) {
    return { kpssScoreType: "KPSS / Özel Sınav", hasInterview: true };
  }
  if (lower.includes("işçi")) {
    return { kpssScoreType: "KPSS / Kura", hasInterview: false };
  }

  if (educationLevel === "Ortaöğretim") {
    return { kpssScoreType: "KPSS P94", hasInterview: false };
  }
  if (educationLevel === "Önlisans") {
    return { kpssScoreType: "KPSS P93", hasInterview: false };
  }
  return { kpssScoreType: "KPSS P3", hasInterview: lower.includes("mülakat") || lower.includes("sözlü") };
}

function inferEligibility(text, hasInterview, sourceName) {
  const lower = trLower(text);

  if (
    lower.includes("sonuçları açıklandı") ||
    lower.includes("cevap kâğıtları") ||
    lower.includes("branş bazında")
  ) {
    return {
      eligibility: "kontrol_et",
      eligibilityLabel: "Bilgilendirme",
      eligibilityNote: "ÖSYM resmi sınav/sonuç duyurusu; detaylar için ilanı inceleyin.",
    };
  }

  if (
    lower.includes("bilişim") ||
    lower.includes("uzman yardımc") ||
    lower.includes("denetçi") ||
    lower.includes("kontrolör") ||
    lower.includes("müfettiş") ||
    lower.includes("subay") ||
    lower.includes("pilot")
  ) {
    return {
      eligibility: "kontrol_et",
      eligibilityLabel: "Şartları İncele",
      eligibilityNote:
        "Özel bölüm, dil/sınav veya yaş kriterleri içerebilir; başvuru kılavuzunu kontrol edin.",
    };
  }

  if (
    hasInterview ||
    lower.includes("güvenlik") ||
    lower.includes("gemi adamı") ||
    lower.includes("işçi")
  ) {
    return {
      eligibility: "sartli_uygun",
      eligibilityLabel: "Şartlı Uygun",
      eligibilityNote:
        "Mesleki sertifika, fiziki yeterlilik veya ek değerlendirme şartı bulunabilir.",
    };
  }

  return {
    eligibility: "tam_uygun",
    eligibilityLabel: "Tam Uygun",
    eligibilityNote: `${sourceName} üzerinden yayınlanan güncel KPSS/kamu personel alımı.`,
  };
}

function isAcademicAnnouncement(text) {
  const lower = trLower(text);
  return (
    lower.includes("öğretim üyesi") ||
    lower.includes("öğretim elemanı") ||
    lower.includes("araştırma görevlisi") ||
    lower.includes("öğretim görevlisi") ||
    lower.includes("doktor öğretim") ||
    lower.includes("profesör") ||
    lower.includes("doçent") ||
    lower.includes("akademik personel")
  );
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: REQUEST_HEADERS,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
  return res.text();
}

/**
 * 1. Kaynak: ÖSYM Resmi Duyurular Sayfası
 */
async function fetchOsymListings(todayIso) {
  const sourceUrl = "https://www.osym.gov.tr/Duyurular/Index";
  const html = await fetchText(sourceUrl);

  const itemRegex =
    /<a\s+class="duyuru-list-item"\s+href="([^"]+)"[\s\S]*?<span\s+class="duyuru-list-day">([^<]+)<\/span>[\s\S]*?<span\s+class="duyuru-list-my">([^<]+)<\/span>[\s\S]*?<span\s+class="duyuru-list-title">([^<]+)<\/span>/gi;

  const results = [];
  let match;
  while ((match = itemRegex.exec(html)) !== null) {
    const rawHref = match[1].trim();
    const dayStr = decodeHtmlEntities(match[2]);
    const monthYearStr = decodeHtmlEntities(match[3]);
    const rawTitle = decodeHtmlEntities(match[4]);

    const lowerTitle = trLower(rawTitle);
    if (!/\bkpss\b|\bekpss\b|kamu personel/.test(lowerTitle)) {
      continue;
    }

    const myParts = monthYearStr.split(/\s+/);
    const monthNum = parseTurkishMonth(myParts[0] ?? "");
    const yearNum = Number.parseInt(myParts[1] ?? "", 10);
    const dayNum = Number.parseInt(dayStr, 10);

    const publishedAt =
      Number.isFinite(yearNum) && monthNum && Number.isFinite(dayNum)
        ? toIsoDate(yearNum, monthNum, dayNum)
        : todayIso;

    // Keep recent KPSS announcements (last 90 days)
    const ageDays = daysBetweenIso(publishedAt, todayIso);
    if (ageDays > 90 || ageDays < -30) {
      continue;
    }

    const absoluteUrl = resolveOfficialUrl(rawHref, SOURCE_ROOTS.osym);
    if (!absoluteUrl) {
      continue;
    }

    const educationLevel = inferEducationLevel(rawTitle);
    const isPlacement =
      lowerTitle.includes("tercih") ||
      lowerTitle.includes("yerleştirme") ||
      lowerTitle.includes("kılavuz") ||
      lowerTitle.includes("başvuru");

    const { kpssScoreType, hasInterview } = inferKpssMeta(educationLevel, rawTitle);
    const eligibilityInfo = inferEligibility(rawTitle, hasInterview, "ÖSYM");

    const hash = computeListingHash(absoluteUrl, rawTitle);
    results.push({
      id: `osym-${hash}`,
      hash,
      source: "ÖSYM Duyurular",
      institution: "ÖSYM",
      institutionShort: "ÖSYM",
      institutionAccent: "blue",
      position: rawTitle,
      departmentDetail: isPlacement
        ? "ÖSYM Merkezi Yerleştirme / Tercih Duyurusu"
        : "ÖSYM Resmi KPSS Sınav ve Sıralama Duyurusu",
      educationLevel,
      kpssScoreType,
      minScore: null,
      city: "Türkiye Geneli",
      quota: null,
      employmentType: "657 Kadrolu",
      publishedAt,
      deadline: null,
      isActive: isPlacement || ageDays <= 14,
      isNewToday: publishedAt === todayIso,
      ...eligibilityInfo,
      applicationChannel: "ÖSYM AİS / Resmi Portal",
      url: absoluteUrl,
      listingUrl: absoluteUrl,
      requirements: [
        "Resmi duyuru ve tercih kılavuzu ÖSYM üzerinden yayımlanmıştır",
        "Başvuru ve tercih tarihleri için ÖSYM duyuru detay sayfasını inceleyiniz",
        isPlacement
          ? "KPSS puan üstünlüğüne göre merkezi yerleştirme kuralları geçerlidir"
          : "İlgili sınav dönemi aday işlemleri ekranından erişim sağlanır",
      ],
      hasInterview: false,
    });
  }

  return results.slice(0, 15);
}

/**
 * 2. Kaynak: Kariyer Kapısı Resmi RSS Akışı
 */
async function fetchKariyerKapisiListings(todayIso) {
  const sourceUrl = "https://kariyerkapisi.gov.tr/RSS";
  const xml = await fetchText(sourceUrl);

  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  const results = [];
  let match;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const rawTitle = decodeHtmlEntities(
      block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? ""
    );
    const rawLink = decodeHtmlEntities(
      block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] ??
        block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i)?.[1] ??
        ""
    );
    const resolvedLink = resolveOfficialUrl(rawLink, SOURCE_ROOTS.kariyerKapisi);
    const rawCategory = decodeHtmlEntities(
      block.match(/<category>([\s\S]*?)<\/category>/i)?.[1] ?? ""
    );
    const rawPubDate = decodeHtmlEntities(
      block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? ""
    );

    if (!rawTitle || !resolvedLink) continue;
    if (isAcademicAnnouncement(`${rawTitle} ${rawCategory}`)) continue;

    // Split "KURUM ADI - İLAN BAŞLIĞI" cleanly
    let rawInstitution = "Kamu Kurumu";
    let rawPosition = rawTitle;
    const dashParts = rawTitle.split(/\s+-\s+/);
    if (dashParts.length >= 2) {
      rawInstitution = dashParts[0].trim();
      // Remove duplicated institution name if repeated after first dash
      const rest = dashParts.slice(1).join(" - ").trim();
      rawPosition =
        trLower(rest).startsWith(trLower(rawInstitution))
          ? rest.slice(rawInstitution.length).replace(/^[\s-]+/, "").trim() || rest
          : rest;
    }

    const institution = toTurkishTitleCase(
      rawInstitution.replace(/\s+REKTÖRLÜĞÜ$/i, "")
    );
    const position = toTurkishTitleCase(rawPosition);

    let publishedAt = todayIso;
    if (rawPubDate) {
      const parsedDate = new Date(rawPubDate);
      if (!Number.isNaN(parsedDate.getTime())) {
        publishedAt = getIstanbulDateString(parsedDate);
      }
    }

    const educationLevel = inferEducationLevel(`${rawTitle} ${rawCategory}`);
    const employmentType = inferEmploymentType(rawTitle, rawCategory);
    const city = inferCity(institution, rawTitle);
    const quota = inferQuota(rawPosition);
    const { kpssScoreType, hasInterview } = inferKpssMeta(educationLevel, rawTitle);
    const eligibilityInfo = inferEligibility(rawTitle, hasInterview, "Kariyer Kapısı");

    const hash = computeListingHash(resolvedLink, rawTitle);
    results.push({
      id: `kk-${hash}`,
      hash,
      source: "Kariyer Kapısı",
      institution,
      institutionShort: pickInstitutionShort(institution),
      institutionAccent: pickAccent(institution),
      position,
      departmentDetail: rawCategory || "Kariyer Kapısı Aktif Kamu Alım İlanı",
      educationLevel,
      kpssScoreType,
      minScore: null,
      city,
      quota,
      employmentType,
      publishedAt,
      deadline: null,
      isActive: true, // Kariyer Kapısı RSS sadece aktif ilanları servis eder
      isNewToday: publishedAt === todayIso,
      ...eligibilityInfo,
      applicationChannel: "Kariyer Kapısı (e-Devlet)",
      url: resolvedLink,
      listingUrl: resolvedLink,
      requirements: [
        "Başvurular e-Devlet üzerinden Kariyer Kapısı Kamu İşe Alım portalından yapılır",
        `İlan kategorisi: ${rawCategory || employmentType}`,
        "KPSS puan şartı, özel belgeler ve son başvuru saati için resmi ilan detayını inceleyiniz",
      ],
      hasInterview,
    });
  }

  return results;
}

/**
 * 3. Kaynak: T.C. SBB Kamu İlan Portalı (kamuilan.sbb.gov.tr)
 */
async function fetchSbbKamuIlanListings(todayIso) {
  const sourceUrl = "https://kamuilan.sbb.gov.tr/";
  const html = await fetchText(sourceUrl);

  const nav2Idx = html.indexOf('id="nav2"');
  const slice = nav2Idx !== -1 ? html.slice(nav2Idx) : html;

  const liRegex = /<li>\s*<time class='cbp_tmtime'><h4>([^<]+)<\/h4><h3>([^<]+)<\/h3><\/time>([\s\S]*?)<\/li>/gi;
  const anchorRegex =
    /<a\s+href='(ilanDetay\.aspx\?kod=[^']+)'[^>]*>[\s\S]*?<p\s+class='alt_p1'>([\s\S]*?)<\/p><p\s+class='alt_p2'>([\s\S]*?)<\/p>/gi;

  const results = [];
  let liMatch;

  while ((liMatch = liRegex.exec(slice)) !== null) {
    const pubDay = decodeHtmlEntities(liMatch[1]);
    const pubMonth = decodeHtmlEntities(liMatch[2]);
    const liBody = liMatch[3];

    const publishedAt =
      parseDayMonthWithYear(pubDay, pubMonth, todayIso) ?? todayIso;

    let aMatch;
    while ((aMatch = anchorRegex.exec(liBody)) !== null) {
      const relHref = aMatch[1].trim();
      const rawInstitution = decodeHtmlEntities(aMatch[2]);
      const rawDetailsHtml = aMatch[3];
      const rawDetails = decodeHtmlEntities(rawDetailsHtml);

      if (!rawInstitution || !rawDetails) continue;
      if (isAcademicAnnouncement(`${rawInstitution} ${rawDetails}`)) continue;

      // Extract date range "( 25 Aralık - 8 Ocak )"
      const rangeMatch = rawDetails.match(
        /\(\s*(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)\s*-\s*(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]+)\s*\)/
      );

      let deadline = null;
      if (rangeMatch) {
        deadline = parseDayMonthWithYear(rangeMatch[3], rangeMatch[4], todayIso);
      }

      const cleanedHeadline = rawDetails
        .replace(/\(\s*\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s*-\s*\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s*\)/g, "")
        .trim();

      const institution = toTurkishTitleCase(rawInstitution);
      const position = toTurkishTitleCase(cleanedHeadline);
      const absoluteUrl = resolveOfficialUrl(relHref, SOURCE_ROOTS.sbbKamuIlan);
      if (!absoluteUrl) continue;

      const educationLevel = inferEducationLevel(`${rawInstitution} ${cleanedHeadline}`);
      const employmentType = inferEmploymentType(cleanedHeadline);
      const city = inferCity(institution, cleanedHeadline);
      const quota = inferQuota(cleanedHeadline);
      const { kpssScoreType, hasInterview } = inferKpssMeta(
        educationLevel,
        cleanedHeadline
      );
      const eligibilityInfo = inferEligibility(
        cleanedHeadline,
        hasInterview,
        "SBB Kamu İlan"
      );

      const isActive = deadline ? daysBetweenIso(todayIso, deadline) >= 0 : true;
      const hash = computeListingHash(
        absoluteUrl,
        `${rawInstitution} ${cleanedHeadline} ${deadline ?? publishedAt}`
      );

      results.push({
        id: `sbb-${hash}`,
        hash,
        source: "SBB Kamu İlan",
        institution,
        institutionShort: pickInstitutionShort(institution),
        institutionAccent: pickAccent(institution),
        position,
        departmentDetail: "Cumhurbaşkanlığı Strateji ve Bütçe Başkanlığı Kamu İlan",
        educationLevel,
        kpssScoreType,
        minScore: null,
        city,
        quota,
        employmentType,
        publishedAt,
        deadline,
        isActive,
        isNewToday: publishedAt === todayIso,
        ...eligibilityInfo,
        applicationChannel: "SBB Kamu İlan / Kurum Portalı",
        url: absoluteUrl,
        listingUrl: absoluteUrl,
        requirements: [
          rangeMatch
            ? `Başvuru dönemi: ${rangeMatch[1]} ${rangeMatch[2]} – ${rangeMatch[3]} ${rangeMatch[4]}`
            : "Başvuru tarihleri ilan metninde belirtilmiştir",
          `İstihdam türü: ${employmentType}`,
          "KPSS puan türü, mezuniyet bölümü ve özel belgeler için resmi ilan metnini inceleyiniz",
        ],
        hasInterview,
      });
    }
  }

  return results;
}

async function readExistingPayload() {
  try {
    const raw = await fs.readFile(OUTPUT_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      listings: Array.isArray(parsed?.listings) ? parsed.listings : [],
      healthHistory: Array.isArray(parsed?.healthHistory)
        ? parsed.healthHistory
        : [],
    };
  } catch {
    // First run or file does not exist yet
  }
  return { listings: [], healthHistory: [] };
}

async function main() {
  const now = new Date();
  const updatedAt = now.toISOString();
  const todayIso = getIstanbulDateString(now);

  console.log(`[kpss-radar] Veri taraması başlatılıyor (${todayIso})...`);

  const sourceConfigs = [
    {
      name: "ÖSYM Duyurular",
      url: "https://www.osym.gov.tr/Duyurular/Index",
      runner: () => fetchOsymListings(todayIso),
    },
    {
      name: "Kariyer Kapısı",
      url: "https://kariyerkapisi.gov.tr/RSS",
      runner: () => fetchKariyerKapisiListings(todayIso),
    },
    {
      name: "SBB Kamu İlan",
      url: "https://kamuilan.sbb.gov.tr/",
      runner: () => fetchSbbKamuIlanListings(todayIso),
    },
  ];

  const settled = await Promise.allSettled(
    sourceConfigs.map(async (src) => {
      const items = await src.runner();
      return { src, items };
    })
  );

  const sourceReports = [];
  const sourceCounts = {};
  const warnings = [];
  const freshlyFetched = [];

  for (let i = 0; i < settled.length; i += 1) {
    const outcome = settled[i];
    const src = sourceConfigs[i];
    if (outcome.status === "fulfilled") {
      const count = outcome.value.items.length;
      sourceCounts[src.name] = count;
      console.log(`  ✓ ${src.name}: ${count} ilan bulundu`);
      sourceReports.push({
        name: src.name,
        url: src.url,
        status: "ok",
        fetched: count,
      });
      if (count === 0) {
        const msg = `${src.name} kaynağından 0 ilan alındı; kaynak geçici olarak boş veya sayfa yapısı değişmiş olabilir.`;
        warnings.push(msg);
        console.warn(`  ! Uyarı: ${msg}`);
      }
      freshlyFetched.push(...outcome.value.items);
    } else {
      const reason = outcome.reason?.message ?? String(outcome.reason);
      sourceCounts[src.name] = 0;
      const msg = `${src.name} kaynağından veri alınamadı (0 ilan): ${reason}`;
      warnings.push(msg);
      console.warn(`  ! ${msg}`);
      sourceReports.push({
        name: src.name,
        url: src.url,
        status: "error",
        fetched: 0,
        error: reason,
      });
    }
  }

  // Merge with existing listings.json using URL + Title SHA-256 hash deduplication
  const existingPayload = await readExistingPayload();
  const existingListings = existingPayload.listings;
  const isIncrementalRun = existingListings.length > 0;
  const dedupMap = new Map();

  for (const item of existingListings) {
    if (!item) continue;
    const rawExistingUrl = item.listingUrl || item.url || "";
    const baseForExisting =
      item.source === "ÖSYM Duyurular"
        ? SOURCE_ROOTS.osym
        : item.source === "Kariyer Kapısı"
          ? SOURCE_ROOTS.kariyerKapisi
          : item.source === "SBB Kamu İlan"
            ? SOURCE_ROOTS.sbbKamuIlan
            : SOURCE_ROOTS.osym;
    const normalizedExistingUrl = resolveOfficialUrl(rawExistingUrl, baseForExisting);
    if (!normalizedExistingUrl) continue;

    const hash =
      typeof item.hash === "string" && item.hash.length > 0
        ? item.hash
        : computeListingHash(normalizedExistingUrl, item.position ?? "");

    // Refresh date-relative flags on existing entries
    const isActive = item.deadline
      ? daysBetweenIso(todayIso, item.deadline) >= 0
      : Boolean(item.isActive ?? true);

    const discoveredAt =
      typeof item.discoveredAt === "string" ? item.discoveredAt : undefined;

    dedupMap.set(hash, {
      ...item,
      hash,
      url: normalizedExistingUrl,
      listingUrl: normalizedExistingUrl,
      isActive,
      isNewToday:
        item.publishedAt === todayIso || discoveredAt === todayIso,
    });
  }

  let newAddedCount = 0;
  let duplicateSkippedCount = 0;

  for (const item of freshlyFetched) {
    if (dedupMap.has(item.hash)) {
      duplicateSkippedCount += 1;
      // Preserve existing entry identity while refreshing live status/link/deadline
      const prev = dedupMap.get(item.hash);
      const discoveredAt =
        typeof prev.discoveredAt === "string" ? prev.discoveredAt : undefined;
      dedupMap.set(item.hash, {
        ...prev,
        url: item.listingUrl,
        listingUrl: item.listingUrl,
        isActive: item.isActive,
        isNewToday:
          item.publishedAt === todayIso || discoveredAt === todayIso,
        deadline: item.deadline ?? prev.deadline ?? null,
      });
    } else {
      newAddedCount += 1;
      const discoveredAt = isIncrementalRun ? todayIso : undefined;
      dedupMap.set(item.hash, {
        ...item,
        ...(discoveredAt ? { discoveredAt } : {}),
        isNewToday:
          item.publishedAt === todayIso || discoveredAt === todayIso,
      });
    }
  }

  // Sort merged listings: active first, newest published first, nearest deadline first
  const mergedListings = Array.from(dedupMap.values()).sort((a, b) => {
    const activeA = a.isActive ? 1 : 0;
    const activeB = b.isActive ? 1 : 0;
    if (activeA !== activeB) return activeB - activeA;
    if (b.publishedAt !== a.publishedAt) {
      return b.publishedAt.localeCompare(a.publishedAt);
    }
    if (a.deadline && b.deadline) {
      return a.deadline.localeCompare(b.deadline);
    }
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return a.institution.localeCompare(b.institution, "tr");
  });

  const healthHistoryEntry = {
    checkedAt: updatedAt,
    date: todayIso,
    totalCount: mergedListings.length,
    newCount: newAddedCount,
    sourceCounts,
    warningsCount: warnings.length,
  };

  const healthHistory = [
    ...existingPayload.healthHistory.filter(
      (item) => item && typeof item.checkedAt === "string"
    ),
    healthHistoryEntry,
  ].slice(-7);

  const payload = {
    updatedAt,
    referenceDate: todayIso,
    totalCount: mergedListings.length,
    newCount: newAddedCount,
    sourceCounts,
    warnings,
    healthHistory,
    sources: sourceReports,
    listings: mergedListings,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

  const summaryCounts = Object.entries(sourceCounts)
    .map(([name, count]) => `${name}: ${count}`)
    .join(" | ");
  console.log(
    `[kpss-radar] Tamamlandı -> Toplam: ${mergedListings.length} ilan | Yeni (newCount): ${newAddedCount} | Tekilleştirilen: ${duplicateSkippedCount}`
  );
  console.log(`[kpss-radar] Kaynak sayıları -> ${summaryCounts}`);
  if (warnings.length > 0) {
    console.warn(`[kpss-radar] Uyarılar (${warnings.length}):`, warnings);
  }
  console.log(`[kpss-radar] Kayıt yeri: ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error("[kpss-radar] Kritik hata:", err);
  process.exitCode = 1;
});
