"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { updateRoundRobinRoundsAction } from "@/lib/actions/round-robin";
import type { ActionState } from "@/lib/actions/types";

export function RoundRobinRoundsControl({
  slug,
  rounds,
  maxRounds,
  completedRounds,
  started,
  closed,
}: {
  slug: string;
  rounds: number | null;
  maxRounds: number;
  completedRounds: number;
  started: boolean;
  closed: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(rounds === null ? "" : String(rounds));
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<ActionState | null>(null);

  if (closed) return null;

  function submit() {
    const formData = new FormData();
    formData.set("slug", slug);
    formData.set("rounds", value.trim());
    startTransition(async () => {
      const result = await updateRoundRobinRoundsAction(formData);
      setState(result);
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-lg border border-sky-500/30 bg-sky-500/5 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-sky-300">
        <ListOrdered className="h-4 w-4" />
        Nombre de tours
      </div>
      <p className="text-xs text-muted-foreground">
        {started
          ? `Tour ${Math.min(completedRounds + 1, maxRounds)} en cours · ${completedRounds} tour${completedRounds > 1 ? "s" : ""} terminé${completedRounds > 1 ? "s" : ""}. Tu peux réduire le nombre de tours même après le démarrage : les matchs au-delà de la nouvelle limite sont retirés, les scores déjà saisis sont conservés.`
          : "Laisse vide pour que tout le monde affronte chacun (cycle complet), ou fixe un nombre de tours. Les adversaires du tour suivant ne sont révélés qu'à la fin du tour en cours."}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="rr-rounds" className="text-xs">
            Tours (1 à {maxRounds}, vide = complet)
          </Label>
          <Input
            id="rr-rounds"
            type="number"
            min={1}
            max={maxRounds}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Complet"
            className="w-40"
          />
        </div>
        <Button size="sm" onClick={submit} disabled={pending}>
          {pending ? "Enregistrement..." : "Mettre à jour"}
        </Button>
      </div>
      {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
    </div>
  );
}
