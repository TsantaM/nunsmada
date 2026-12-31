"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CharacterPortrait } from "@/components/character/character-portrait";
import { formatBestOf } from "@/lib/best-of";
import type { BracketMatch } from "@/lib/queries/brackets";

const STATUS_LABELS: Record<BracketMatch["status"], string> = {
  pending: "À venir",
  ready: "Prêt à jouer",
  bye: "BYE",
  completed: "Terminé",
};

/** Vue complète d'un combat : score, vainqueur et équipes de personnages utilisées. */
export function MatchDetailsDialog({
  match,
  matchNumber,
  roundTitle,
  pendingSlots,
  open,
  onOpenChange,
}: {
  match: BracketMatch;
  matchNumber: number;
  roundTitle: string;
  pendingSlots: [string | null, string | null];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const winner = match.winnerId === match.player1?.id
    ? match.player1
    : match.winnerId === match.player2?.id
      ? match.player2
      : null;

  const slots = [
    {
      player: match.player1,
      score: match.score1,
      bye: match.slot1Bye,
      pending: pendingSlots[0],
      teams: match.characterTeams.player1,
    },
    {
      player: match.player2,
      score: match.score2,
      bye: match.slot2Bye,
      pending: pendingSlots[1],
      teams: match.characterTeams.player2,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-300">
            Match {matchNumber} · {roundTitle}
          </p>
          <DialogTitle>Détails du combat</DialogTitle>
          <DialogDescription>
            {formatBestOf(match.bestOf)} · {STATUS_LABELS[match.status]}
            {winner ? ` · Vainqueur : ${winner.displayName}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {slots.map((slot, i) => {
            const isWinner = Boolean(slot.player && winner?.id === slot.player.id);
            return (
              <div
                key={i}
                className={`space-y-2 rounded-lg border p-3 ${
                  isWinner ? "border-orange-500/40 bg-orange-500/5" : "border-border/70 bg-muted/10"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {slot.player ? (
                      slot.player.username ? (
                        <Link
                          href={`/joueurs/${slot.player.username}`}
                          className="truncate text-sm font-semibold hover:underline"
                        >
                          {slot.player.displayName}
                        </Link>
                      ) : (
                        <span className="truncate text-sm font-semibold">
                          {slot.player.displayName}
                        </span>
                      )
                    ) : slot.bye ? (
                      <span className="text-sm italic text-muted-foreground">BYE</span>
                    ) : (
                      <span className="truncate text-sm italic text-muted-foreground">
                        {slot.pending ?? "—"}
                      </span>
                    )}
                    {isWinner && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-300">
                        <Trophy className="h-2.5 w-2.5" />
                        Vainqueur
                      </span>
                    )}
                  </div>
                  <span
                    className={`w-8 shrink-0 text-right font-mono text-lg font-bold ${
                      isWinner ? "text-orange-300" : "text-muted-foreground"
                    }`}
                  >
                    {slot.score ?? ""}
                  </span>
                </div>

                <div className="border-t border-border/50 pt-2">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Équipes utilisées {slot.teams.length > 0 ? `(${slot.teams.length})` : ""}
                  </p>
                  {slot.teams.length === 0 ? (
                    <p className="text-xs italic text-muted-foreground">
                      Aucune équipe renseignée pour ce combat.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {slot.teams.map((team, index) => (
                        <div key={index} className="space-y-1">
                          <p className="text-[10px] font-semibold text-orange-300/80">
                            Équipe {index + 1}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {team.map((character) => (
                              <span
                                key={character.id}
                                className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-card px-1.5 py-1"
                              >
                                <CharacterPortrait
                                  character={character}
                                  size="sm"
                                  className="h-7 w-7 rounded-sm"
                                />
                                <span className="text-[11px] font-medium">{character.name}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
