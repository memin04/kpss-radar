import type { KpssListing } from "@/data/mockListings";
import type { ComputedEligibility } from "@/lib/eligibility";
import { formatTurkishDate } from "@/lib/dateUtils";
import { resolveListingUrl } from "@/lib/urlUtils";

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, " ").trim();
  if (/[",;\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}

export function exportSavedAsCsv(
  listings: KpssListing[],
  eligibilityMap: Map<string, ComputedEligibility>,
  notes: Record<string, string>,
  referenceDate: string
) {
  const header = [
    "Kurum",
    "Kadro",
    "Düzey",
    "Şehir",
    "KPSS Puan Türü",
    "Son Başvuru",
    "Uygunluk",
    "Notum",
    "Resmi Link",
  ];

  const rows = listings.map((item) => {
    const elig = eligibilityMap.get(item.id)?.label ?? item.eligibilityLabel;
    const deadlineText = item.deadline
      ? formatTurkishDate(item.deadline)
      : "İlanda Belirtilir";
    const resolvedUrl =
      resolveListingUrl(
        item.listingUrl || item.url,
        item.source,
        item.applicationChannel
      ) ?? "";

    return [
      item.institution,
      item.position,
      item.educationLevel,
      item.city,
      item.kpssScoreType,
      deadlineText,
      elig,
      notes[item.id] ?? "",
      resolvedUrl,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  // UTF-8 BOM for proper Turkish characters in Excel
  const csvContent = `\uFEFF${header.join(",")}\n${rows.join("\n")}\n`;
  triggerDownload(
    csvContent,
    `kpss-radar-kaydedilenler-${referenceDate}.csv`,
    "text/csv;charset=utf-8"
  );
}

export function exportSavedAsMarkdown(
  listings: KpssListing[],
  eligibilityMap: Map<string, ComputedEligibility>,
  notes: Record<string, string>,
  referenceDate: string
) {
  const lines = [
    "# KPSS Radar — Kaydedilen İlanlar",
    "",
    `- Tarih: ${formatTurkishDate(referenceDate)}`,
    `- Toplam Kaydedilen: ${listings.length}`,
    "",
    "| Kurum | Kadro | Düzey | Şehir | Son Başvuru | Uygunluk | Notum | Bağlantı |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];

  for (const item of listings) {
    const elig = eligibilityMap.get(item.id)?.label ?? item.eligibilityLabel;
    const deadlineText = item.deadline
      ? formatTurkishDate(item.deadline)
      : "İlanda Belirtilir";
    const resolvedUrl = resolveListingUrl(
      item.listingUrl || item.url,
      item.source,
      item.applicationChannel
    );
    const linkCell = resolvedUrl
      ? `[İlana Git](${resolvedUrl})`
      : "Resmi link yok";

    lines.push(
      `| ${escapeMarkdownCell(item.institution)} | ${escapeMarkdownCell(item.position)} | ${escapeMarkdownCell(item.educationLevel)} | ${escapeMarkdownCell(item.city)} | ${escapeMarkdownCell(deadlineText)} | ${escapeMarkdownCell(elig)} | ${escapeMarkdownCell(notes[item.id] ?? "-")} | ${linkCell} |`
    );
  }

  triggerDownload(
    `${lines.join("\n")}\n`,
    `kpss-radar-kaydedilenler-${referenceDate}.md`,
    "text/markdown;charset=utf-8"
  );
}
