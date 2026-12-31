"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, Pencil, Plus, Save, Swords, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { CharacterSelector } from "@/components/character/character-selector";
import { CharacterPortrait } from "@/components/character/character-portrait";

import {
  deleteLineupAction,
  saveLineupAction,
  toggleLineupVisibilityAction,
} from "@/lib/actions/characters";
import { MAX_CHARACTER_LINEUPS } from "@/lib/validations/characters";
import type { CharacterLineup } from "@/lib/queries/characters";

type Draft = {
  id?: string;
  name: string;
  characterIds: string[];
};

const EMPTY_DRAFT: Draft = { name: "", characterIds: [] };

export function LineupsPanel({ lineups }: { lineups: CharacterLineup[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [formOpen, setFormOpen] = useState(false);
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const editing = Boolean(draft.id);
  const canAdd = !editing && lineups.length < MAX_CHARACTER_LINEUPS;

  function startEdit(lineup: CharacterLineup) {
    setState(null);
    setDraft({
      id: lineup.id,
      name: lineup.name,
      characterIds: lineup.characters.map((c) => c.id),
    });
    setFormOpen(true);
  }

  function cancelEdit() {
    setState(null);
    setDraft(EMPTY_DRAFT);
    setFormOpen(false);
  }

  function save() {
    setState(null);
    startTransition(async () => {
      const result = await saveLineupAction(draft);
      setState(result);
      if (result.ok) {
        setDraft(EMPTY_DRAFT);
        setFormOpen(false);
        router.refresh();
      }
    });
  }

  function toggleVisibility(lineup: CharacterLineup) {
    setState(null);
    setTogglingId(lineup.id);
    startTransition(async () => {
      const result = await toggleLineupVisibilityAction({
        id: lineup.id,
        isPublic: !lineup.isPublic,
      });
      setState(result);
      setTogglingId(null);
      if (result.ok) router.refresh();
    });
  }

  function remove(id: string) {
    setState(null);
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteLineupAction(id);
      setState(result);
      setDeletingId(null);
      if (result.ok) {
        if (draft.id === id) {
          setDraft(EMPTY_DRAFT);
          setFormOpen(false);
        }
        router.refresh();
      }
    });
  }

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Swords className="h-5 w-5 text-orange-400" />
            Mes équipes de personnages
          </CardTitle>
          <CardDescription>
            Enregistre tes compositions de tournoi : 2 à 3 personnages par équipe, jusqu&apos;à{" "}
            {MAX_CHARACTER_LINEUPS} équipes. (Distinct de ton équipe de joueurs avec diminutif.)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {lineups.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {lineups.map((lineup) => (
                <div
                  key={lineup.id}
                  className="rounded-lg border border-border/80 bg-muted/20 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold">{lineup.name}</p>
                    <div className="flex shrink-0 items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={
                              lineup.isPublic
                                ? "h-8 w-8 text-orange-400 hover:text-orange-300"
                                : "h-8 w-8 text-muted-foreground"
                            }
                            aria-label={
                              lineup.isPublic
                                ? `Masquer ${lineup.name} du profil public`
                                : `Afficher ${lineup.name} sur le profil public`
                            }
                            aria-pressed={lineup.isPublic}
                            disabled={pending}
                            onClick={() => toggleVisibility(lineup)}
                          >
                            {togglingId === lineup.id ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : lineup.isPublic ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {lineup.isPublic
                            ? "Visible sur ton profil public — clique pour la masquer."
                            : "Active pour rendre cette équipe visible sur ton profil public. Par défaut, elle ne l'est pas."}
                        </TooltipContent>
                      </Tooltip>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Modifier ${lineup.name}`}
                        disabled={pending}
                        onClick={() => startEdit(lineup)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        aria-label={`Supprimer ${lineup.name}`}
                        disabled={pending}
                        onClick={() => remove(lineup.id)}
                      >
                        {deletingId === lineup.id ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {lineup.characters.map((character) => (
                      <div key={character.id} title={character.name}>
                        <CharacterPortrait character={character} size="md" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {canAdd && !editing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="max-w-full whitespace-normal"
              onClick={() => {
                setState(null);
                setDraft({ ...EMPTY_DRAFT });
                setFormOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4 shrink-0" />
              Créer une équipe
            </Button>
          )}

          {formOpen && (
            <div className="space-y-4 rounded-xl border border-orange-500/30 bg-orange-500/5 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {editing ? "Modifier l'équipe" : "Nouvelle équipe"}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={cancelEdit}
                  disabled={pending}
                >
                  <X className="mr-1 h-3.5 w-3.5" />
                  Annuler
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lineup-name">Nom de l&apos;équipe</Label>
                <Input
                  id="lineup-name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  disabled={pending}
                  placeholder="Ex. Équipe ranked, Combo Rasengan..."
                  maxLength={40}
                />
              </div>

              <CharacterSelector
                key={draft.id ?? "new-lineup"}
                selectedIds={draft.characterIds}
                onChange={(ids) => setDraft({ ...draft, characterIds: ids })}
                min={2}
                max={3}
                slotLabels={["Perso 1", "Perso 2", "Perso 3 (optionnel)"]}
                idPrefix="lineup"
                disabled={pending}
              />

              <Button
                type="button"
                onClick={save}
                disabled={pending || draft.name.trim().length < 2 || draft.characterIds.length < 2}
              >
                {pending ? (
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                {editing ? "Enregistrer les modifications" : "Créer l'équipe"}
              </Button>
            </div>
          )}

          {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}

          {lineups.length === 0 && !editing && (
            <p className="text-sm text-muted-foreground">
              Aucune équipe de personnages enregistrée pour le moment.
            </p>
          )}
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
