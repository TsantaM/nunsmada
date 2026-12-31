"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CharacterPortrait } from "@/components/character/character-portrait";
import { CharacterSelector } from "@/components/character/character-selector";
import { getCharacters } from "@/lib/characters";

/**
 * Saisie des équipes de personnages utilisées par un joueur au cours d'une série.
 * Le nombre d'équipes autorisé est imposé par le score en cours (voir `maxMatchTeamsForSide`).
 */
export function MatchTeamPicker({
  playerName,
  teams,
  maxTeams,
  onChange,
}: {
  playerName: string;
  teams: string[][];
  maxTeams: number;
  onChange: (teams: string[][]) => void;
}) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const canAdd = teams.length < maxTeams;

  function addTeam() {
    if (!canAdd) return;
    onChange([...teams, []]);
    setEditingIndex(teams.length);
  }

  function updateTeam(index: number, ids: string[]) {
    const next = [...teams];
    next[index] = ids;
    onChange(next);
    if (ids.length >= 3) setEditingIndex(null);
  }

  function removeTeam(index: number) {
    onChange(teams.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2 rounded-lg border border-border/70 bg-muted/10 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{playerName}</p>
          <p className="text-[11px] text-muted-foreground">
            {teams.length}/{maxTeams} équipe{teams.length > 1 || maxTeams > 1 ? "s" : ""}
            {" · 1 de départ + 1 par défaite"}
          </p>
        </div>
        {canAdd && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 px-2.5 text-xs"
            onClick={addTeam}
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            Ajouter une équipe
          </Button>
        )}
      </div>

      {teams.length === 0 ? (
        <button
          type="button"
          onClick={addTeam}
          className="flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-border py-3 text-xs text-muted-foreground transition-colors hover:border-orange-500/40 hover:text-orange-300"
        >
          <Plus className="h-3.5 w-3.5" />
          Ajouter la première équipe
        </button>
      ) : (
        <div className="space-y-1.5">
          {teams.map((ids, index) => {
            const characters = getCharacters(ids);
            return (
              <div
                key={index}
                className="flex items-center gap-2 rounded-md border border-border/60 bg-card/70 p-2"
              >
                <span className="w-14 shrink-0 text-[10px] font-semibold uppercase text-muted-foreground">
                  Équipe {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingIndex(index)}
                  aria-label={`Modifier l'équipe ${index + 1} de ${playerName}`}
                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-0.5 text-left transition-colors hover:bg-accent/60"
                >
                  {characters.length === 0 ? (
                    <span className="text-xs italic text-muted-foreground">
                      Choisir les personnages…
                    </span>
                  ) : (
                    characters.map((character) => (
                      <CharacterPortrait
                        key={character.id}
                        character={character}
                        size="sm"
                        className="h-8 w-8"
                      />
                    ))
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => removeTeam(index)}
                  aria-label={`Retirer l'équipe ${index + 1} de ${playerName}`}
                  className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={editingIndex !== null} onOpenChange={(open) => !open && setEditingIndex(null)}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {playerName} · Équipe {editingIndex !== null ? editingIndex + 1 : ""}
            </DialogTitle>
            <DialogDescription>
              Sélectionne 1 à 3 personnages utilisés pour cette manche. La sélection de 3
              personnages referme automatiquement la fenêtre.
            </DialogDescription>
          </DialogHeader>
          {editingIndex !== null && (
            <CharacterSelector
              key={`${playerName}-${editingIndex}`}
              selectedIds={teams[editingIndex] ?? []}
              onChange={(ids) => updateTeam(editingIndex, ids)}
              min={1}
              max={3}
              slotLabels={["Perso 1", "Perso 2", "Perso 3"]}
              idPrefix={`match-team-${editingIndex}`}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
