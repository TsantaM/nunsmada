"use client";

import { useState } from "react";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FinalStandings } from "@/components/tournoi/final-standings";
import type { Standing } from "@/lib/standings";

export function FinalStandingsDialog({
  standings,
  isMajor = false,
}: {
  standings: Standing[];
  isMajor?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (standings.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 border-orange-500/40 text-orange-300 hover:text-orange-200"
        >
          <Trophy className="h-3.5 w-3.5" />
          Classement final
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Classement final</DialogTitle>
          <DialogDescription>
            Du champion au dernier joueur, avec le parcours et le bilan de chaque participant.
          </DialogDescription>
        </DialogHeader>
        <FinalStandings standings={standings} compact isMajor={isMajor} />
      </DialogContent>
    </Dialog>
  );
}
