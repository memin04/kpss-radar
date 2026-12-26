"use client";

import { Bookmark, Clock, Sparkles } from "lucide-react";

export type QuickScope = "all" | "today" | "active" | "saved";

interface SummaryCardsProps {
  todayCount: number;
  activeCount: number;
  urgentCount: number;
  savedCount: number;
  activeScope: QuickScope;
  onSelectScope: (scope: QuickScope) => void;
}

export function SummaryCards({
  todayCount,
  activeCount,
  urgentCount,
  savedCount,
  activeScope,
  onSelectScope,
}: SummaryCardsProps) {
  const handleToggle = (scope: Exclude<QuickScope, "all">) => {
    onSelectScope(activeScope === scope ? "all" : scope);
  };

  const cards = [
    {
      scope: "today" as const,
      title: "Bugün Yeni",
      count: todayCount,
      subtitle:
        todayCount > 0 ? "Son 24 saat" : "Bugün yeni ilan yok",
      icon: Sparkles,
      iconBg: "bg-blue-50 text-blue-600 ring-blue-600/15",
      activeRing:
        "ring-2 ring-blue-600 border-blue-200 bg-blue-50/40",
      dotColor: "bg-blue-600",
    },
    {
      scope: "active" as const,
      title: "Başvurusu Devam Edenler",
      count: activeCount,
      subtitle:
        urgentCount > 0
          ? `${urgentCount} ilan son 3 günde`
          : "Aktif başvurular",
      icon: Clock,
      iconBg: "bg-emerald-50 text-emerald-600 ring-emerald-600/15",
      activeRing:
        "ring-2 ring-emerald-600 border-emerald-200 bg-emerald-50/40",
      dotColor: "bg-emerald-600",
    },
    {
      scope: "saved" as const,
      title: "Kaydedilenler",
      count: savedCount,
      subtitle:
        savedCount > 0 ? "Takip listeniz" : "Henüz kayıt yok",
      icon: Bookmark,
      iconBg: "bg-amber-50 text-amber-600 ring-amber-600/20",
      activeRing:
        "ring-2 ring-amber-500 border-amber-200 bg-amber-50/40",
      dotColor: "bg-amber-500",
    },
  ];

  return (
    <section
      aria-label="Özet istatistikler"
      className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected = activeScope === card.scope;

        return (
          <button
            key={card.scope}
            type="button"
            aria-pressed={isSelected}
            onClick={() => handleToggle(card.scope)}
            className={`group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 sm:px-4 sm:py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
              isSelected
                ? `${card.activeRing} shadow-2xs`
                : "border-slate-200/85 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:bg-slate-50/50"
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${card.iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-700">
                  {card.title}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {card.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isSelected && (
                <span
                  className={`h-2 w-2 rounded-full ${card.dotColor}`}
                  aria-hidden="true"
                />
              )}
              <span className="font-display text-2xl font-bold tracking-tight tabular-nums text-slate-900">
                {card.count}
              </span>
            </div>
          </button>
        );
      })}
    </section>
  );
}
