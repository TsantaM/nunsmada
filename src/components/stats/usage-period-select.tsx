"use client";

import { useRouter } from "next/navigation";
import { CalendarRange } from "lucide-react";
import type { UsagePeriodOption } from "@/lib/queries/character-usage";

const GROUPS: UsagePeriodOption["group"][] = ["Périodes rapides", "Années", "Mois"];

export function UsagePeriodSelect({
  period,
  periods,
}: {
  period: string;
  periods: UsagePeriodOption[];
}) {
  const router = useRouter();

  return (
    <label className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <CalendarRange className="h-4 w-4 text-orange-400" />
      <span className="sr-only">Période analysée</span>
      <select
        aria-label="Période analysée"
        value={period}
        onChange={(event) => {
          const next = event.target.value;
          router.push(next === "all" ? "/statistiques" : `/statistiques?periode=${encodeURIComponent(next)}`);
        }}
        className="h-9 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground outline-none transition-colors hover:border-orange-500/60 focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
      >
        {GROUPS.map((group) => {
          const options = periods.filter((option) => option.group === group);
          if (options.length === 0) return null;
          return (
            <optgroup key={group} label={group}>
              {options.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </label>
  );
}
