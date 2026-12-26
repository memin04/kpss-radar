export const SOURCE_ROOT_DOMAINS = {
  osym: "https://www.osym.gov.tr",
  kariyerKapisi: "https://kariyerkapisi.gov.tr",
  sbbKamuIlan: "https://kamuilan.sbb.gov.tr",
} as const;

function getSourceBaseOrigin(
  source?: string,
  applicationChannel?: string
): string | null {
  const hint = `${source ?? ""} ${applicationChannel ?? ""}`.toLocaleLowerCase(
    "tr-TR"
  );

  if (hint.includes("ösym") || hint.includes("osym")) {
    return SOURCE_ROOT_DOMAINS.osym;
  }
  if (hint.includes("kariyer kapısı") || hint.includes("kariyer kapisi")) {
    return SOURCE_ROOT_DOMAINS.kariyerKapisi;
  }
  if (hint.includes("sbb") || hint.includes("kamu ilan")) {
    return SOURCE_ROOT_DOMAINS.sbbKamuIlan;
  }
  return null;
}

function cleanRawUrl(rawUrl: string): string {
  return rawUrl
    .replace(/&amp;/gi, "&")
    .replace(/[\r\n\t]+/g, "")
    .trim();
}

/**
 * Göreceli veya eksik URL'leri kaynağın kök domainine göre tam `https://` adresine çevirir.
 * Geçersiz veya boş URL'ler için `null` döner.
 */
export function resolveListingUrl(
  rawUrl?: string | null,
  source?: string,
  applicationChannel?: string
): string | null {
  if (typeof rawUrl !== "string") return null;

  const cleaned = cleanRawUrl(rawUrl);
  if (
    !cleaned ||
    cleaned === "#" ||
    cleaned === "/" ||
    /^(?:javascript|data|mailto|tel|vbscript):/i.test(cleaned)
  ) {
    return null;
  }

  let candidate = cleaned;

  // Protocol-relative URLs (//www.osym.gov.tr/...)
  if (candidate.startsWith("//")) {
    candidate = `https:${candidate}`;
  } else if (/^https?:\/\//i.test(candidate)) {
    // Already has a protocol
  } else if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/|\?|$)/i.test(candidate)) {
    // Bare hostname without protocol (e.g., osym.gov.tr/duyuru)
    candidate = `https://${candidate}`;
  } else {
    // Relative path (e.g., /kpss-20262-... or ilanDetay.aspx?kod=...)
    const baseOrigin = getSourceBaseOrigin(source, applicationChannel);
    if (!baseOrigin) return null;
    try {
      candidate = new URL(candidate, `${baseOrigin}/`).toString();
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return null;
    }
    // Enforce https://
    if (parsed.protocol === "http:") {
      parsed.protocol = "https:";
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isSbbSessionDetailUrl(url: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.toLowerCase() === "kamuilan.sbb.gov.tr" &&
      parsed.pathname.toLowerCase().includes("ilandetay.aspx")
    );
  } catch {
    return false;
  }
}

/**
 * SBB Kamu İlan detay linkinden `kod` parametresini döndürür.
 */
export function extractSbbKod(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.toLowerCase() !== "kamuilan.sbb.gov.tr") return null;
    const kod = parsed.searchParams.get("kod")?.trim();
    return kod && kod.length > 0 ? kod : null;
  } catch {
    return null;
  }
}
