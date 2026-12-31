"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MatchTeamPicker } from "@/components/tournoi/match-team-picker";
import { submitScoreAction } from "@/lib/actions/brackets";
import { bestOfLabels, formatBestOf, winsNeeded } from "@/lib/best-of";
import { maxGamesInSeries, maxMatchTeamsForSide } from "@/lib/match-teams";
import type { MatchCharacterTeams } from "@/lib/match-teams";
import type { ActionState } from "@/lib/actions/types";

export function ScoreForm({
  matchId,
  bestOf,
  player1Name,
  player2Name,
  score1,
  score2,
  characterTeams,
  onSaved,
  onCancel,
}: {
  matchId: string;
  bestOf: number;
  player1Name: string;
  player2Name: string;
  score1: number | null;
  score2: number | null;
  characterTeams?: MatchCharacterTeams;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<ActionState | null>(null);
  const [value1, setValue1] = useState(score1 === null ? "" : String(score1));
  const [value2, setValue2] = useState(score2 === null ? "" : String(score2));
  const [teams1, setTeams1] = useState<string[][]>(
    () => characterTeams?.player1.map((team) => team.map((c) => c.id)) ?? [],
  );
  const [teams2, setTeams2] = useState<string[][]>(
    () => characterTeams?.player2.map((team) => team.map((c) => c.id)) ?? [],
  );
  const needed = winsNeeded(bestOf);
  const { ft } = bestOfLabels(bestOf);
  const maxGames = maxGamesInSeries(bestOf);

  const s1 = value1.trim() === "" ? 0 : Number(value1);
  const s2 = value2.trim() === "" ? 0 : Number(value2);
  const max1 = maxMatchTeamsForSide(bestOf, s1, s2);
  const max2 = maxMatchTeamsForSide(bestOf, s2, s1);

  /** Au changement de score, on retire les équipes qui dépassent le nouveau plafond. */
  function handleScoreChange(field: "score1" | "score2", raw: string) {
    const next1 = field === "score1" ? raw : value1;
    const next2 = field === "score2" ? raw : value2;
    const v1 = next1.trim() === "" ? 0 : Number(next1);
    const v2 = next2.trim() === "" ? 0 : Number(next2);
    setValue1(next1);
    setValue2(next2);
    setTeams1((prev) => prev.slice(0, maxMatchTeamsForSide(bestOf, v1, v2)));
    setTeams2((prev) => prev.slice(0, maxMatchTeamsForSide(bestOf, v2, v1)));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    // Un champ laissé vide vaut 0 manche remportée.
    for (const field of ["score1", "score2"]) {
      const raw = String(formData.get(field) ?? "").trim();
      formData.set(field, raw === "" ? "0" : raw);
    }
    formData.set("matchId", matchId);
    formData.set(
      "matchTeams",
      JSON.stringify({ player1: teams1.slice(0, max1), player2: teams2.slice(0, max2) }),
    );
    startTransition(async () => {
      const result = await submitScoreAction(formData);
      setState(result);
      if (result.ok) {
        onSaved?.();
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2.5">
        {[
          { id: `s1-${matchId}`, field: "score1" as const, name: player1Name, value: value1 },
          { id: `s2-${matchId}`, field: "score2" as const, name: player2Name, value: value2 },
        ].map((slot) => (
          <div
            key={slot.field}
            className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/20 px-4 py-3"
          >
            <label htmlFor={slot.id} className="min-w-0 truncate text-sm font-medium">
              {slot.name}
            </label>
            <Input
              id={slot.id}
              name={slot.field}
              type="number"
              min={0}
              max={needed}
              value={slot.value}
              onChange={(e) => handleScoreChange(slot.field, e.target.value)}
              placeholder="0"
              className="h-11 w-20 text-center text-lg font-semibold"
              aria-label={`Score de ${slot.name}`}
            />
          </div>
        ))}
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        {formatBestOf(bestOf)} · {needed} victoire{needed > 1 ? "s" : ""} pour gagner · champ vide = 0
      </p>

      <div className="space-y-2 border-t border-border/60 pt-3">
        <div>
          <p className="text-sm font-semibold">Équipes utilisées</p>
          <p className="text-[11px] text-muted-foreground">
            {ft} : 1 équipe de départ, puis 1 nouvelle équipe à chaque défaite suivie d&apos;une
            manche jouée ({maxGames} manches maximum). Tu peux revenir à une équipe déjà utilisée.
          </p>
          <p className="text-[11px] text-orange-300/80">
            Score saisi : jusqu&apos;à {max1} équipe{max1 > 1 ? "s" : ""} pour {player1Name} ·{" "}
            {max2} pour {player2Name}
          </p>
        </div>
        <MatchTeamPicker
          playerName={player1Name}
          teams={teams1}
          maxTeams={max1}
          onChange={setTeams1}
        />
        <MatchTeamPicker
          playerName={player2Name}
          teams={teams2}
          maxTeams={max2}
          onChange={setTeams2}
        />
      </div>

      {state && !state.ok && (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {state.message}
        </p>
      )}

      <div className="flex gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
            Annuler
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={pending}>
          {pending && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
          {score1 === null ? "Enregistrer le score" : "Mettre à jour le score"}
        </Button>
      </div>
    </form>
  );
}
