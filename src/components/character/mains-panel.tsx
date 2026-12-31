"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Crown, LoaderCircle, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CharacterSelector } from "@/components/character/character-selector";
import { CharacterPortrait } from "@/components/character/character-portrait";
import { getCharacter } from "@/lib/characters";
import { saveMainsAction } from "@/lib/actions/characters";

const MAIN_RANKS = [
  { label: "MAIN", slot: "Main" },
  { label: "SECONDAIRE", slot: "Secondaire" },
  { label: "POCKET", slot: "Pocket" },
];

export function MainsPanel({ initialIds }: { initialIds: string[] }) {
  const router = useRouter();
  const [savedIds, setSavedIds] = useState<string[]>(initialIds.slice(0, 3));
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);

  const currentInSlot =
    openSlot === null ? null : (getCharacter(savedIds[openSlot] ?? "") ?? null);
  const excludedIds =
    openSlot === null ? [] : savedIds.filter((_, index) => index !== openSlot);

  function persist(ids: string[]) {
    setState(null);
    startTransition(async () => {
      const result = await saveMainsAction(ids);
      setState(result);
      if (result.ok) router.refresh();
    });
  }

  function applySlot(slot: number, ids: string[]) {
    if (ids.length === 0 && savedIds.length <= 1) {
      setState({ ok: false, message: "Tu dois garder au moins 1 main." });
      return;
    }

    const next = savedIds.filter((_, index) => index !== slot);
    const picked = ids[0];
    if (picked) {
      next.splice(Math.min(slot, next.length), 0, picked);
    }

    setSavedIds(next);
    setOpenSlot(null);
    persist(next);
  }

  return (
    <Card className="border-orange-500/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Crown className="h-5 w-5 text-orange-400" />
          Mes mains
        </CardTitle>
        <CardDescription>
          Clique sur un rang pour choisir ton personnage (1 à 3, dans l&apos;ordre de préférence).
          L&apos;enregistrement est automatique et ta sélection apparaît sur ta fiche publique.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {pending && (
          <p className="flex items-center gap-2 text-xs text-orange-300">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            Enregistrement automatique...
          </p>
        )}

        <div className="grid grid-cols-3 gap-3 rounded-xl border border-border/80 bg-gradient-to-br from-orange-500/10 via-card to-violet-600/10 p-4">
          {MAIN_RANKS.map((rank, index) => {
            const character = getCharacter(savedIds[index] ?? "");
            return (
              <button
                key={rank.label}
                type="button"
                disabled={pending}
                aria-label={
                  character
                    ? `Modifier ${rank.slot} : ${character.name}`
                    : `Choisir ${rank.slot}`
                }
                onClick={() => {
                  setState(null);
                  setOpenSlot(index);
                }}
                className="group flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-1 text-center transition-colors hover:border-orange-500/50 hover:bg-orange-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              >
                <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-orange-300">
                  {rank.label}
                </span>
                {character ? (
                  <>
                    <CharacterPortrait
                      character={character}
                      size="lg"
                      className="ring-2 ring-orange-500/50 transition-transform group-hover:scale-[1.03]"
                    />
                    <p className="w-full truncate text-xs font-semibold">{character.base}</p>
                    <p className="w-full truncate text-[11px] text-muted-foreground">
                      {character.variant ?? "—"}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-orange-300 opacity-80 group-hover:opacity-100">
                      <Pencil className="h-3 w-3" />
                      Modifier
                    </span>
                  </>
                ) : (
                  <div className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border border-dashed border-border text-muted-foreground/70 transition-colors group-hover:border-orange-500/60 group-hover:text-orange-300 sm:h-20 sm:w-20">
                    <Plus className="h-5 w-5" />
                    <span className="text-[10px]">Choisir</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}

        <Dialog
          open={openSlot !== null}
          onOpenChange={(open) => {
            if (!open) setOpenSlot(null);
          }}
        >
          <DialogContent className="flex max-h-[calc(100vh-2rem)] max-w-[calc(100%-3rem)] flex-col overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 pr-6">
                <Crown className="h-4 w-4 text-orange-400" />
                Choisir ton {MAIN_RANKS[openSlot ?? 0].slot}
              </DialogTitle>
              <DialogDescription>
                Un clic sur un personnage enregistre automatiquement ton choix.
              </DialogDescription>
            </DialogHeader>

            {openSlot !== null && (
              <CharacterSelector
                key={`main-slot-${openSlot}`}
                selectedIds={currentInSlot ? [currentInSlot.id] : []}
                onChange={(ids) => applySlot(openSlot, ids)}
                min={0}
                max={1}
                slotLabels={[MAIN_RANKS[openSlot].slot]}
                idPrefix={`main-slot-${openSlot}`}
                excludedIds={excludedIds}
                disabled={pending}
              />
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-end"
              onClick={() => setOpenSlot(null)}
            >
              Fermer
            </Button>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
