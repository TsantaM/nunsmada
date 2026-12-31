import Link from "next/link";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BracketCanvas } from "@/components/tournoi/bracket-canvas";
import { BracketMatchCard } from "@/components/tournoi/bracket-match-card";
import { FinalStandingsDialog } from "@/components/tournoi/final-standings-dialog";
import { AdminMajorToggle } from "@/components/tournoi/admin-major-toggle";
import { StatusBadge } from "@/components/tournoi/status-badge";
import { BestOfBadge } from "@/components/tournoi/best-of-badge";
import { formatBestOf } from "@/lib/best-of";
import {
  getPendingSlotLabels,
  getScoreLockedMatchIds,
  numberMatches,
} from "@/lib/brackets";
import { computeFinalStandings, computeRoundRobinStandings } from "@/lib/standings";
import { getMajorPointAwards } from "@/lib/major-points";
import { formatRoundRobinRounds } from "@/lib/round-robin";
import type { BracketData, BracketMatch } from "@/lib/queries/brackets";

export async function BracketView({
  data,
  isOrganizer = false,
  isAdmin = false,
  readOnly = false,
  preview = false,
  embedded = false,
  compact = false,
}: {
  data: BracketData;
  isOrganizer?: boolean;
  isAdmin?: boolean;
  /** Mode lecture seule : aucune saisie de score, quel que soit le rôle. */
  readOnly?: boolean;
  /** Aperçu avant génération du bracket (pas encore de matchs en base). */
  preview?: boolean;
  /** Intégré dans une carte existante : masque l'en-tête du tournament. */
  embedded?: boolean;
  compact?: boolean;
}) {
  const { tournament, matches, upperRounds, lowerRounds } = data;
  const matchNumbers = numberMatches(matches);
  const pendingSlotLabels = getPendingSlotLabels(matches, matchNumbers);
  const lockedScoreMatches = getScoreLockedMatchIds(
    matches,
    tournament.status !== "in_progress",
  );
  const roundRobinRounds = Math.max(
    0,
    ...matches.filter((m) => m.bracketSide === "round_robin").map((m) => m.round),
  );
  const roundRobinByRound = Array.from({ length: roundRobinRounds }, (_, i) =>
    matches.filter((m) => m.bracketSide === "round_robin" && m.round === i + 1),
  );
  const upperByRound = Array.from({ length: upperRounds }, (_, i) =>
    matches.filter((m) => m.bracketSide === "upper" && m.round === i + 1),
  );
  const lowerByRound = Array.from({ length: lowerRounds }, (_, i) =>
    matches.filter((m) => m.bracketSide === "lower" && m.round === i + 1),
  );
  const grandFinals = matches
    .filter((m) => m.bracketSide === "grand_final")
    .sort((a, b) => a.matchNumber - b.matchNumber);
  // Le Set 2 (reset) n'apparaît que lorsqu'il est réellement joué.
  const visibleGrandFinals = grandFinals.filter(
    (m) => m.matchNumber === 1 || m.status === "ready" || m.status === "completed",
  );
  const decidingMatch = [...matches]
    .reverse()
    .find(
      (m) =>
        m.status === "completed" &&
        m.winnerId &&
        (m.bracketSide === "grand_final" ||
          (tournament.format === "single_elimination" &&
            m.bracketSide === "upper" &&
            !m.nextMatchId)),
    );
  const isRoundRobin = tournament.format === "round_robin";
  const standings =
    tournament.status === "completed"
      ? isRoundRobin
        ? computeRoundRobinStandings(matches, data.participants)
        : computeFinalStandings(
            matches,
            data.participants,
            upperRounds,
            tournament.format,
            tournament.isMajor ? await getMajorPointAwards(tournament.id) : undefined,
          )
      : [];
  const champion = isRoundRobin
    ? standings[0]?.player ?? null
    : tournament.status === "completed" && decidingMatch
      ? [decidingMatch.player1, decidingMatch.player2].find(
          (p) => p?.id === decidingMatch.winnerId,
        )
      : null;

  // Conditions de lecture seule isolées : un seul point de décision pour l'édition.
  const canEditMatch = (m: BracketMatch) =>
    !readOnly &&
    isOrganizer &&
    !lockedScoreMatches.has(m.id) &&
    (m.status === "ready" || m.status === "completed");

  const renderMatch = (m: BracketMatch) => (
    <BracketMatchCard
      key={m.id}
      match={m}
      matchNumber={matchNumbers.get(m.id) ?? 0}
      pendingSlots={pendingSlotLabels.get(m.id) ?? [null, null]}
      upperRounds={upperRounds}
      format={tournament.format}
      canEdit={canEditMatch(m)}
    />
  );

  const renderColumn = (
    key: string,
    title: string,
    roundMatches: BracketMatch[],
    accent = false,
  ) => (
    <div key={key} className="flex shrink-0 flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            accent ? "text-orange-300" : "text-muted-foreground"
          }`}
        >
          {title}
        </p>
        {roundMatches[0] && (
          <span className="text-[10px] text-muted-foreground/70">
            {formatBestOf(roundMatches[0].bestOf)}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-3">{roundMatches.map(renderMatch)}</div>
    </div>
  );

  // Conditions d'affichage isolées : le mode lecture seule masque toute action.
  const showHeader = !embedded;
  const showAdminPromotion = isAdmin && !readOnly && !embedded;
  const showOrganizerLink = isOrganizer && !readOnly;

  return (
    <div className="space-y-5">
      {showHeader && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={tournament.status} />
              <BestOfBadge bestOf={tournament.bestOf} />
              {!isRoundRobin && (
                <BestOfBadge bestOf={tournament.finalsBestOf} className="border-orange-500/40 text-orange-300" />
              )}
              {isRoundRobin && (
                <Badge variant="outline" className="border-sky-500/40 text-sky-300">
                  {formatRoundRobinRounds(
                    tournament.roundRobinRounds ?? null,
                    data.participants.length,
                  )}
                </Badge>
              )}
              {readOnly && (
                <Badge variant="outline" className="border-sky-500/40 text-sky-300">
                  {preview ? "Aperçu · lecture seule" : "Lecture seule"}
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">{tournament.name}</h1>
            <p className="text-xs text-muted-foreground">
              {isRoundRobin
                ? `${formatRoundRobinRounds(tournament.roundRobinRounds ?? null, data.participants.length)} · ${formatBestOf(tournament.bestOf)} · les adversaires du tour suivant sont révélés une fois le tour en cours terminé.`
                : `Phase normale ${formatBestOf(tournament.bestOf)} · Finales ${formatBestOf(tournament.finalsBestOf)}${tournament.format === "double_elimination" ? " · Reset Grande Finale : Winner 1 set, Loser 2 sets (3-2 puis 3-1)" : ""}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {standings.length > 0 && (
              <FinalStandingsDialog standings={standings} isMajor={tournament.isMajor} />
            )}
            {showAdminPromotion && (
              <AdminMajorToggle
                tournamentId={tournament.id}
                isMajor={tournament.isMajor}
                format={tournament.format}
                status={tournament.status}
                pointsFinalized={Boolean(tournament.majorPointsFinalizedAt)}
              />
            )}
            {showOrganizerLink && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/organiser/${tournament.slug}`}>Gérer le tournoi</Link>
              </Button>
            )}
            <Button asChild variant="ghost" size="sm">
              <Link href={`/tournois/${tournament.slug}`}>Fiche du tournoi</Link>
            </Button>
          </div>
        </div>
      )}

      {embedded && readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline" className="border-sky-500/40 text-sky-300">
            {preview ? "Aperçu · lecture seule" : "Lecture seule"}
          </Badge>
          {standings.length > 0 && (
            <FinalStandingsDialog standings={standings} isMajor={tournament.isMajor} />
          )}
        </div>
      )}

      {champion && (
        <div className="flex items-center gap-3 rounded-lg border border-orange-500/40 bg-orange-500/10 px-4 py-3">
          <Trophy className="h-6 w-6 text-orange-400" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-orange-300">Champion</p>
            <p className="text-lg font-bold">{champion.displayName}</p>
          </div>
        </div>
      )}

      <BracketCanvas compact={compact}>
        {isRoundRobin ? (
          <div className="flex w-max items-start gap-6">
            {roundRobinByRound.map((roundMatches, idx) =>
              renderColumn(
                `rr-${idx}`,
                `Tour ${idx + 1}`,
                roundMatches,
                idx + 1 === roundRobinByRound.length && tournament.status === "in_progress",
              ),
            )}
          </div>
        ) : tournament.format === "double_elimination" ? (
          <div className="flex w-max items-start gap-8">
            <div className="flex flex-col gap-7">
              <section className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-orange-300">
                  Winner
                </p>
                <div className="flex items-start gap-6">
                  {upperByRound.map((roundMatches, idx) =>
                    renderColumn(`upper-${idx}`, `Round ${idx + 1}`, roundMatches),
                  )}
                </div>
              </section>

              <div className="border-t border-border/60" />

              <section className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-sky-300">
                  Loser
                </p>
                <div className="flex items-start gap-6">
                  {lowerByRound.map((roundMatches, idx) =>
                    renderColumn(`lower-${idx}`, `Round ${idx + 1}`, roundMatches),
                  )}
                </div>
              </section>
            </div>

            <div className="flex w-52 shrink-0 flex-col gap-2.5 pt-6 sm:w-56">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-300">
                  Grande Finale
                </p>
                <span className="text-[10px] text-muted-foreground/70">
                  {formatBestOf(tournament.finalsBestOf)}
                </span>
              </div>
              <div className="flex flex-col gap-3">
                {visibleGrandFinals.map(renderMatch)}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex w-max items-start gap-6">
            {upperByRound.map((roundMatches, idx) =>
              renderColumn(`round-${idx}`, `Round ${idx + 1}`, roundMatches),
            )}
            {visibleGrandFinals.length > 0 &&
              renderColumn("grand-final", "Finales", visibleGrandFinals, true)}
          </div>
        )}
      </BracketCanvas>
    </div>
  );
}
