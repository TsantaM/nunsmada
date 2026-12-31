"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogOut, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { addTeamMembersAction, leaveTeamAction } from "@/lib/actions/teams";
import type { ActionState } from "@/lib/actions/types";

export function TeamManagePanel({ teamSlug }: { teamSlug: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"add" | "leave" | null>(null);
  const [state, setState] = useState<ActionState | null>(null);

  function addMembers(formData: FormData) {
    formData.set("teamSlug", teamSlug);
    setBusy("add");
    startTransition(async () => {
      const result = await addTeamMembersAction({ ok: false, message: "" }, formData);
      setState(result);
      setBusy(null);
      if (result.ok) router.refresh();
    });
  }

  function leave() {
    setBusy("leave");
    startTransition(async () => {
      const result = await leaveTeamAction();
      setState(result);
      setBusy(null);
      if (result.ok) {
        router.push("/equipes");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border/70 bg-muted/20 p-4">
        <form action={addMembers} className="space-y-3">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-orange-400" />
            <Label htmlFor="team-players" className="text-sm font-semibold">
              Ajouter des joueurs
            </Label>
          </div>
          <p className="text-xs text-muted-foreground">
            Un pseudo par ligne ou séparés par des virgules (« Kirua », « ID | Kirua » acceptés).
            Seuls les comptes joueurs sans équipe peuvent être ajoutés.
          </p>
          <Textarea
            id="team-players"
            name="playerList"
            rows={3}
            disabled={pending}
            placeholder={"Kirua\nNanadaime"}
            className="font-mono text-xs"
            required
          />
          <Button type="submit" variant="outline" size="sm" disabled={pending || busy !== null}>
            {busy === "add" ? (
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="mr-2 h-4 w-4" />
            )}
            Ajouter à l&apos;équipe
          </Button>
        </form>
      </div>

      {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <div>
          <p className="text-sm font-semibold">Quitter l&apos;équipe</p>
          <p className="text-xs text-muted-foreground">
            Tu peux partir à tout moment ; l&apos;équipe continue d&apos;exister tant qu&apos;elle a
            des membres.
          </p>
        </div>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={pending || busy !== null}
          onClick={leave}
        >
          {busy === "leave" ? (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="mr-2 h-4 w-4" />
          )}
          Quitter l&apos;équipe
        </Button>
      </div>
    </div>
  );
}
