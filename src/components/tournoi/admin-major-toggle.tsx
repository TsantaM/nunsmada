"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { setTournamentMajorAction } from "@/lib/actions/tournaments";
import { getMajorToggleState } from "@/lib/major-eligibility";
import type { ActionState } from "@/lib/actions/types";
import type { Role, TournamentFormat, TournamentStatus } from "@/db/schema/shared";

export function AdminMajorToggle({
  tournamentId,
  isMajor,
  format,
  status,
  pointsFinalized = false,
  compact = false,
}: {
  tournamentId: string;
  isMajor: boolean;
  format: TournamentFormat;
  status: TournamentStatus;
  pointsFinalized?: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<ActionState | null>(null);

  // Conditions isolées dans src/lib/major-eligibility.ts
  const view = getMajorToggleState({
    role: "admin" as Role,
    format,
    status,
    isMajor,
    pointsFinalized,
  });

  function run(wantMajor: boolean) {
    const formData = new FormData();
    formData.set("tournamentId", tournamentId);
    formData.set("major", String(wantMajor));
    startTransition(async () => {
      const result = await setTournamentMajorAction(formData);
      setState(result);
      if (result.ok) router.refresh();
    });
  }

  switch (view.kind) {
    case "hidden":
      return null;

    case "finalized":
      return (
        <Badge variant="outline" className="border-orange-500/50 bg-orange-500/10 text-orange-300">
          <Sparkles className="mr-1 h-3 w-3" /> Major · points comptés
        </Badge>
      );

    case "ineligible":
      return (
        <div className="space-y-1">
          <Button variant="outline" size={compact ? "sm" : "default"} disabled>
            <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Major indisponible
          </Button>
          {!compact && <p className="text-xs text-muted-foreground">{view.reason}</p>}
        </div>
      );

    case "promote":
    case "demote":
      return (
        <div className="space-y-2">
          <Button
            variant={view.kind === "demote" ? "outline" : "default"}
            size={compact ? "sm" : "default"}
            disabled={pending}
            onClick={() => run(view.kind === "promote")}
            className={view.kind === "demote" ? "border-orange-500/40 text-orange-300" : ""}
          >
            {pending ? (
              <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            )}
            {view.kind === "demote" ? "Retirer le label Major" : "Déclarer Major"}
          </Button>
          {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
        </div>
      );
  }
}
