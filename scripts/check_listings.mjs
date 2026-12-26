#!/usr/bin/env node

/**
 * kpss-radar — Veri Duman Testi (Smoke Test)
 *
 * src/data/listings.json içindeki kayıtları denetler:
 *   - Geçerli JSON ve boş olmayan ilan listesi
 *   - Boş kurum adı veya boş kadro/duyuru başlığı yok
 *   - Boş, göreceli veya geçersiz URL yok (tümü tam https://)
 *   - Bozuk veya geçersiz takvim tarihi yok (publishedAt & deadline)
 *   - Tekrarlayan id veya hash yok
 *   - healthHistory (en fazla 7 kayıt) geçerli yapıda
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LISTINGS_PATH = path.resolve(__dirname, "..", "src", "data", "listings.json");

function isValidIsoCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isValidHttpsUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === "https:" &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

function main() {
  const errors = [];

  if (!fs.existsSync(LISTINGS_PATH)) {
    console.error(`[check] HATA: ${LISTINGS_PATH} bulunamadı. Önce 'npm run fetch' çalıştırın.`);
    process.exit(1);
  }

  let data;
  try {
    const raw = fs.readFileSync(LISTINGS_PATH, "utf8");
    data = JSON.parse(raw);
  } catch (err) {
    console.error(`[check] HATA: listings.json geçerli JSON değil -> ${err.message}`);
    process.exit(1);
  }

  if (!data || typeof data !== "object") {
    errors.push("Kök JSON nesnesi geçersiz.");
  }

  if (typeof data.updatedAt !== "string" || Number.isNaN(new Date(data.updatedAt).getTime())) {
    errors.push(`Geçersiz updatedAt tarihi: ${String(data.updatedAt)}`);
  }

  if (!isValidIsoCalendarDate(data.referenceDate)) {
    errors.push(`Geçersiz referenceDate tarihi: ${String(data.referenceDate)}`);
  }

  if (!Array.isArray(data.listings) || data.listings.length === 0) {
    errors.push("listings dizisi boş veya tanımsız.");
  }

  if (Array.isArray(data.healthHistory)) {
    if (data.healthHistory.length > 7) {
      errors.push(`healthHistory en fazla 7 kayıt içermelidir (mevcut: ${data.healthHistory.length}).`);
    }
    data.healthHistory.forEach((entry, idx) => {
      if (
        !entry ||
        typeof entry.checkedAt !== "string" ||
        Number.isNaN(new Date(entry.checkedAt).getTime())
      ) {
        errors.push(`healthHistory[${idx}] geçersiz checkedAt içeriyor.`);
      }
      if (!entry || typeof entry.sourceCounts !== "object" || entry.sourceCounts === null) {
        errors.push(`healthHistory[${idx}] sourceCounts eksik.`);
      }
    });
  } else {
    errors.push("healthHistory dizisi bulunamadı.");
  }

  const seenIds = new Set();
  const seenHashes = new Set();

  if (Array.isArray(data.listings)) {
    data.listings.forEach((item, index) => {
      const tag = `listings[${index}] (${item?.id ?? "id-yok"})`;

      if (!item || typeof item !== "object") {
        errors.push(`${tag}: geçersiz kayıt nesnesi.`);
        return;
      }

      if (typeof item.id !== "string" || item.id.trim().length === 0) {
        errors.push(`${tag}: boş id.`);
      } else if (seenIds.has(item.id)) {
        errors.push(`${tag}: tekrarlayan id (${item.id}).`);
      } else {
        seenIds.add(item.id);
      }

      if (typeof item.hash === "string" && item.hash.length > 0) {
        if (seenHashes.has(item.hash)) {
          errors.push(`${tag}: tekrarlayan hash (${item.hash}).`);
        } else {
          seenHashes.add(item.hash);
        }
      }

      if (typeof item.institution !== "string" || item.institution.trim().length === 0) {
        errors.push(`${tag}: boş kurum adı.`);
      }

      if (typeof item.position !== "string" || item.position.trim().length === 0) {
        errors.push(`${tag}: boş kadro/duyuru başlığı.`);
      }

      const effectiveUrl = item.listingUrl || item.url;
      if (!isValidHttpsUrl(effectiveUrl)) {
        errors.push(`${tag}: boş veya geçersiz URL (${String(effectiveUrl)}).`);
      }

      if (item.url !== undefined && !isValidHttpsUrl(item.url)) {
        errors.push(`${tag}: geçersiz url alanı (${String(item.url)}).`);
      }

      if (!isValidIsoCalendarDate(item.publishedAt)) {
        errors.push(`${tag}: bozuk publishedAt tarihi (${String(item.publishedAt)}).`);
      }

      if (item.deadline !== null && item.deadline !== undefined && !isValidIsoCalendarDate(item.deadline)) {
        errors.push(`${tag}: bozuk deadline tarihi (${String(item.deadline)}).`);
      }
    });
  }

  if (errors.length > 0) {
    console.error(`[check] BAŞARISIZ (${errors.length} hata bulundu):`);
    for (const err of errors.slice(0, 25)) {
      console.error(`  ✗ ${err}`);
    }
    if (errors.length > 25) {
      console.error(`  ... ve ${errors.length - 25} hata daha.`);
    }
    process.exit(1);
  }

  console.log(
    `[check] BAŞARILI -> ${data.listings.length} ilan doğrulandı (0 boş başlık, 0 geçersiz URL, 0 bozuk tarih, sağlık geçmişi: ${data.healthHistory.length}/7).`
  );
}

main();
