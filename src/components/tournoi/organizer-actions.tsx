"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  cancelTournamentAction,
  deleteTournamentAction,
} from "@/lib/actions/tournaments";
import type { ActionState } from "@/lib/actions/types";

export function OrganizerActions({ tournamentId }: { tournamentId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<ActionState | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function run(action: (formData: FormData) => Promise<ActionState>) {
    const formData = new FormData();
    formData.set("tournamentId", tournamentId);
    startTransition(async () => {
      const result = await action(formData);
      setState(result);
      if (result.ok) {
        if (action === deleteTournamentAction) router.push("/mes-tournois");
        else router.refresh();
      }
    });
  }

  return (
    <div className="space-y-3">
      {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => run(cancelTournamentAction)}
        >
          {pending ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
          Annuler le tournoi
        </Button>
        <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <DialogTrigger asChild>
            <Button variant="destructive" disabled={pending}>
              <Trash2 className="mr-2 h-4 w-4" /> Supprimer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Supprimer le tournoi ?</DialogTitle>
              <DialogDescription>
                Cette action est irréversible : le tournoi, les inscriptions et les matchs associés
                seront définitivement supprimés.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                Annuler
              </Button>
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => run(deleteTournamentAction)}
              >
                {pending && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                Oui, supprimer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
