"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, Lock, Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  generateBracketAction,
  shuffleParticipantsAction,
} from "@/lib/actions/brackets";
import type { ActionState } from "@/lib/actions/types";

export function BracketStartControls({
  slug,
  participants,
  started,
  customBracket = false,
}: {
  slug: string;
  participants: Array<{ id: string; displayName: string }>;
  started: boolean;
  customBracket?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"shuffle" | "start" | null>(null);
  const [state, setState] = useState<ActionState | null>(null);

  function run(kind: "shuffle" | "start") {
    const formData = new FormData();
    formData.set("slug", slug);
    setBusy(kind);
    startTransition(async () => {
      const result =
        kind === "shuffle"
          ? await shuffleParticipantsAction(formData)
          : await generateBracketAction(formData);
      setState(result);
      setBusy(null);
      if (result.ok) router.refresh();
    });
  }

  if (started) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-orange-500/40 text-orange-300">
            <Lock className="mr-1 h-3 w-3" /> Événement démarré
          </Badge>
          <span className="text-xs text-muted-foreground">
            Inscriptions, shuffle et réglages désactivés.
          </span>
        </div>
        <Button asChild>
          <Link href={`/tournois/${slug}/bracket`}>
            Ouvrir le bracket et saisir les scores
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <div className="flex flex-wrap gap-2">
        {!customBracket && (
          <Button
            variant="outline"
            onClick={() => run("shuffle")}
            disabled={pending || participants.length < 2}
          >
            {busy === "shuffle" ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Shuffle className="mr-2 h-4 w-4" />
            )}
            Shuffle
          </Button>
        )}
        <Button
          onClick={() => run("start")}
          disabled={pending || participants.length < 2}
        >
          {busy === "start" ? (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Play className="mr-2 h-4 w-4" />
          )}
          Start · Démarrer l&apos;événement
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {customBracket
          ? "Placement personnalisé actif : les cases du premier tour sont définies dans l'éditeur ci-dessus. Start génère le bracket et verrouille les inscriptions et les réglages."
          : "Shuffle rend aléatoire le placement des joueurs. Start génère le bracket et verrouille les inscriptions, le shuffle et les réglages."}
      </p>
      {participants.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Placement actuel :</span>
          {participants.map((p, i) => (
            <span
              key={p.id}
              className="rounded border border-border/60 bg-muted/40 px-2 py-0.5 text-xs"
            >
              #{i + 1} {p.displayName}
            </span>
          ))}
        </div>
      )}
      {participants.length < 2 && (
        <p className="text-xs text-muted-foreground">
          Il faut au moins 2 inscrits pour mélanger ou démarrer.
        </p>
      )}
    </div>
  );
}
