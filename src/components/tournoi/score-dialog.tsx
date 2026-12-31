"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScoreForm } from "@/components/tournoi/score-form";
import type { BracketMatch } from "@/lib/queries/brackets";

export function ScoreDialog({
  match,
  matchNumber,
  roundTitle,
  open,
  onOpenChange,
}: {
  match: BracketMatch;
  matchNumber: number;
  roundTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-300">
            Match {matchNumber} · {roundTitle}
          </p>
          <DialogTitle>Modifier le score</DialogTitle>
          <DialogDescription>
            Saisis les manches remportées par chaque joueur puis les équipes de personnages
            utilisées. Un champ de score vide compte pour 0.
          </DialogDescription>
        </DialogHeader>
        {match.player1 && match.player2 && (
          <ScoreForm
            matchId={match.id}
            bestOf={match.bestOf}
            player1Name={match.player1.displayName}
            player2Name={match.player2.displayName}
            score1={match.score1}
            score2={match.score2}
            characterTeams={match.characterTeams}
            onSaved={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
