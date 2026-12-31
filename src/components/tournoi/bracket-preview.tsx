import { Suspense } from "react";
import { BracketView } from "@/components/tournoi/bracket-view";
import { buildPreviewBracketData } from "@/lib/bracket-preview";
import type { BracketData, BracketPlayer } from "@/lib/queries/brackets";
import type { TournamentFormat, TournamentStatus } from "@/db/schema/shared";

/** Aperçu / état du bracket en lecture seule, sans dupliquer le rendu de `BracketView`. */
export function BracketPreview({
  tournament,
  participants,
  liveData = null,
}: {
  tournament: {
    id: string;
    slug: string;
    name: string;
    isMajor: boolean;
    majorPointsFinalizedAt?: Date | null;
    format: TournamentFormat;
    roundRobinRounds?: number | null;
    status: TournamentStatus;
    bestOf: number;
    finalsBestOf: number;
    organizerId: string;
    customBracket: boolean;
    customBracketSlots?: string | null;
  };
  participants: BracketPlayer[];
  liveData?: BracketData | null;
}) {
  // Conditions isolées : bracket réel si déjà généré, sinon aperçu calculé en mémoire.
  const data =
    liveData ??
    buildPreviewBracketData({
      tournamentId: tournament.id,
      slug: tournament.slug,
      name: tournament.name,
      isMajor: tournament.isMajor,
      majorPointsFinalizedAt: tournament.majorPointsFinalizedAt,
      format: tournament.format,
      roundRobinRounds: tournament.roundRobinRounds,
      status: tournament.status,
      bestOf: tournament.bestOf,
      finalsBestOf: tournament.finalsBestOf,
      organizerId: tournament.organizerId,
      customBracket: tournament.customBracket,
      customBracketSlots: tournament.customBracketSlots
        ? (JSON.parse(tournament.customBracketSlots) as Array<string | null>)
        : null,
      participants,
    });

  if (!data) {
    return (
      <p className="rounded-lg border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
        L&apos;aperçu du bracket apparaîtra dès 2 joueurs inscrits.
      </p>
    );
  }

  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement du bracket...</p>}>
      <BracketView
        data={data}
        readOnly
        preview={!liveData}
        embedded
        compact
      />
    </Suspense>
  );
}
