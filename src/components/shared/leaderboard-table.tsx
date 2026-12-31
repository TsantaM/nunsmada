"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Target, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { LeaderboardEntry } from "@/lib/queries/major-points";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function LeaderboardTable({
  entries,
  currentPlayer = null,
}: {
  entries: LeaderboardEntry[];
  currentPlayer?: { userId: string; displayName: string } | null;
}) {
  const [query, setQuery] = useState("");
  const [showOnlyMe, setShowOnlyMe] = useState(false);

  const myEntry = useMemo(
    () => (currentPlayer ? (entries.find((e) => e.userId === currentPlayer.userId) ?? null) : null),
    [entries, currentPlayer],
  );

  const visible = useMemo(() => {
    if (showOnlyMe && myEntry) return [myEntry];
    const needle = normalize(query);
    if (!needle) return entries;
    return entries.filter(
      (entry) =>
        normalize(entry.displayName).includes(needle) ||
        normalize(entry.username).includes(needle),
    );
  }, [entries, myEntry, query, showOnlyMe]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowOnlyMe(false);
            }}
            placeholder="Rechercher un joueur..."
            aria-label="Rechercher un joueur dans le classement"
            className="pl-9 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Effacer la recherche"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {myEntry && (
          <Button
            type="button"
            variant={showOnlyMe ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setShowOnlyMe((v) => !v);
              setQuery("");
            }}
            className={showOnlyMe ? "" : "border-orange-500/40 text-orange-300"}
          >
            <Target className="mr-1.5 h-3.5 w-3.5" />
            {showOnlyMe ? "Voir tout le classement" : `Ma position · #${myEntry.rank}`}
          </Button>
        )}
      </div>

      {myEntry && (
        <p className="text-xs text-muted-foreground">
          Ton classement : <strong className="font-mono text-orange-300">#{myEntry.rank}</strong> ·{" "}
          <strong className="text-foreground">{myEntry.displayName}</strong> ·{" "}
          <span className="font-mono">{myEntry.totalPoints} pts</span> · {myEntry.majorsPlayed}{" "}
          {myEntry.majorsPlayed > 1 ? "Majors" : "Major"}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
          Aucun joueur trouvé pour « {query} ».
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-14">Rang</TableHead>
              <TableHead>Joueur</TableHead>
              <TableHead className="text-right">Majors</TableHead>
              <TableHead className="text-right">Points</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((entry) => {
              const isMe = myEntry?.userId === entry.userId;
              return (
                <TableRow
                  key={entry.userId}
                  className={
                    isMe
                      ? "bg-sky-500/10 hover:bg-sky-500/15"
                      : entry.rank === 1
                        ? "bg-orange-500/10 hover:bg-orange-500/15"
                        : ""
                  }
                >
                  <TableCell className="font-mono font-bold text-orange-300">#{entry.rank}</TableCell>
                  <TableCell className="font-medium">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/joueurs/${entry.username}`}
                        className="hover:text-orange-400 hover:underline"
                      >
                        {entry.displayName}
                      </Link>
                      {isMe && (
                        <Badge variant="outline" className="border-sky-500/40 text-[10px] text-sky-300">
                          Vous
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    {entry.majorsPlayed}
                  </TableCell>
                  <TableCell className="text-right font-mono text-base font-bold text-orange-300">
                    {entry.totalPoints}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
