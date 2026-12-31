"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { createTeamAction } from "@/lib/actions/teams";
import type { ActionState } from "@/lib/actions/types";

export function CreateTeamForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<ActionState | null>(null);

  function submit(formData: FormData) {
    startTransition(async () => {
      const result = await createTeamAction({ ok: false, message: "" }, formData);
      setState(result);
      if (result.ok && result.slug) {
        router.push(`/equipes/${result.slug}`);
        router.refresh();
      }
    });
  }

  return (
    <form action={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <div className="space-y-2">
          <Label htmlFor="team-name">Nom complet de l&apos;équipe</Label>
          <Input
            id="team-name"
            name="name"
            placeholder="Indomitus"
            maxLength={40}
            disabled={pending}
            required
          />
          {state?.fieldErrors?.name && (
            <p className="text-xs text-destructive">{state.fieldErrors.name[0]}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="team-tag">Diminutif</Label>
          <Input
            id="team-tag"
            name="tag"
            placeholder="ID"
            maxLength={8}
            disabled={pending}
            required
            className="font-mono uppercase"
          />
          {state?.fieldErrors?.tag && (
            <p className="text-xs text-destructive">{state.fieldErrors.tag[0]}</p>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Le diminutif sera affiché devant ton pseudo partout : <strong>ID | Kazami</strong>. Tu pourras
        ensuite ajouter d&apos;autres joueurs qui ne sont pas encore en équipe.
      </p>
      {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <Button type="submit" disabled={pending}>
        {pending ? (
          <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Shield className="mr-2 h-4 w-4" />
        )}
        Créer l&apos;équipe
      </Button>
    </form>
  );
}
