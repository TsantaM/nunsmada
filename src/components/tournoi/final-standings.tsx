import Link from "next/link";
import { Medal, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Standing } from "@/lib/standings";

export function FinalStandings({
  standings,
  compact = false,
  isMajor = false,
}: {
  standings: Standing[];
  compact?: boolean;
  isMajor?: boolean;
}) {
  if (standings.length === 0) return null;
  const showPoints = isMajor && standings.some((s) => s.majorPoints !== null);
  const showSetDiff = standings.some((s) => s.setDiff !== undefined);

  return (
    <Card className={compact ? "border-0 bg-transparent shadow-none" : "border-orange-500/30"}>
      {!compact && (
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-4 w-4 text-orange-400" />
            Classement final
          </CardTitle>
          <CardDescription>Classement officiel à l&apos;issue du tournoi.</CardDescription>
        </CardHeader>
      )}
      <CardContent className={compact ? "p-0" : "pt-0"}>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-14">Rang</TableHead>
              <TableHead>Joueur</TableHead>
              <TableHead>Parcours</TableHead>
              <TableHead className="text-right">V – D</TableHead>
              {showSetDiff && <TableHead className="text-right">Diff. manches</TableHead>}
              {showPoints && <TableHead className="text-right">Points Major</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {standings.map((entry) => (
              <TableRow
                key={entry.player.id}
                className={entry.rank === 1 ? "bg-orange-500/10 hover:bg-orange-500/15" : ""}
              >
                <TableCell className="font-mono font-bold">
                  {entry.rank === 1 ? (
                    <span className="inline-flex items-center gap-1.5 text-orange-300">
                      <Trophy className="h-4 w-4" />1
                    </span>
                  ) : entry.rank <= 3 ? (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Medal className="h-3.5 w-3.5" />
                      {entry.rank}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">#{entry.rank}</span>
                  )}
                </TableCell>
                <TableCell className="font-medium">
                  {entry.player.username ? (
                    <Link
                      href={`/joueurs/${entry.player.username}`}
                      className="hover:text-orange-400 hover:underline"
                    >
                      {entry.player.displayName}
                    </Link>
                  ) : (
                    entry.player.displayName
                  )}
                </TableCell>
                <TableCell>
                  {entry.eliminatedIn ? (
                    <Badge
                      variant={entry.rank === 1 ? "default" : entry.rank <= 3 ? "secondary" : "outline"}
                    >
                      {entry.eliminatedIn}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono text-xs text-muted-foreground">
                  {entry.wins} – {entry.losses}
                </TableCell>
                {showSetDiff && (
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    {entry.setDiff !== undefined && entry.setDiff > 0
                      ? `+${entry.setDiff}`
                      : (entry.setDiff ?? 0)}
                  </TableCell>
                )}
                {showPoints && (
                  <TableCell className="text-right font-mono text-sm font-bold text-orange-300">
                    {entry.majorPoints !== null ? (
                      <span title={`Bonus classement : ${entry.placementBonus ?? 0}`}>
                        {entry.majorPoints}
                        {(entry.placementBonus ?? 0) > 0 && (
                          <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                            (+{entry.placementBonus})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-xs font-normal text-muted-foreground">Invité</span>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
