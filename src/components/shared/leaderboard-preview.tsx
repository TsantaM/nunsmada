import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPointsYear } from "@/lib/points";
import type { LeaderboardEntry } from "@/lib/queries/major-points";

/** Top 8 du classement Major : deux colonnes de 4 sur PC, une seule colonne sur mobile. */
export function LeaderboardPreview({
  entries,
  year,
}: {
  entries: LeaderboardEntry[];
  year: number;
}) {
  if (entries.length === 0) return null;

  const top = entries.slice(0, 8);
  const columns = [top.slice(0, 4), top.slice(4, 8)].filter((col) => col.length > 0);
  const hasMajorPoints = top.some((entry) => entry.totalPoints > 0);

  return (
    <Card className="border-orange-500/30">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-4 w-4 text-orange-400" />
            Classement courant · {formatPointsYear(year)}
          </CardTitle>
          <CardDescription>
            {hasMajorPoints
              ? "Top 8 des points cumulés sur les Majors de la saison."
              : "Les points apparaîtront dès les premiers Majors terminés."}
          </CardDescription>
        </div>
        <Link href="/points" className="text-sm font-medium text-orange-400 hover:underline">
          Classement complet <ArrowRight className="inline h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {columns.map((column, colIndex) => (
            <ol key={colIndex} className="space-y-2">
              {column.map((entry) => (
                <li
                  key={entry.userId}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${
                    entry.rank === 1
                      ? "border-orange-500/40 bg-orange-500/10"
                      : "border-border/60 bg-background/40"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`w-7 shrink-0 font-mono text-xs font-bold ${
                        entry.rank <= 3 ? "text-orange-300" : "text-muted-foreground"
                      }`}
                    >
                      #{entry.rank}
                    </span>
                    <Link
                      href={`/joueurs/${entry.username}`}
                      className="truncate font-medium hover:text-orange-400 hover:underline"
                    >
                      {entry.displayName}
                    </Link>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-mono font-bold text-orange-300">{entry.totalPoints}</span>
                    <span className="ml-1 text-xs text-muted-foreground">pts</span>
                  </div>
                </li>
              ))}
            </ol>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
