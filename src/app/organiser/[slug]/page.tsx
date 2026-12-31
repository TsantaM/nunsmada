import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { TournamentForm } from "@/components/tournoi/tournament-form";
import { OrganizerActions } from "@/components/tournoi/organizer-actions";
import { BracketStartControls } from "@/components/tournoi/bracket-start-controls";
import { PlayerListField } from "@/components/tournoi/player-list-field";
import { CustomBracketEditor } from "@/components/tournoi/custom-bracket-editor";
import { BracketPreview } from "@/components/tournoi/bracket-preview";
import { RoundRobinRoundsControl } from "@/components/tournoi/round-robin-rounds-control";
import { AdminMajorToggle } from "@/components/tournoi/admin-major-toggle";
import { StatusBadge } from "@/components/tournoi/status-badge";
import { GUEST_PREFIX } from "@/lib/player-names";
import { BestOfBadge } from "@/components/tournoi/best-of-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth-guards";
import { getTournamentBySlug } from "@/lib/queries/tournaments";
import { getTournamentBracket } from "@/lib/queries/brackets";
import { FORMAT_LABELS } from "@/components/shared/labels";
import {
  getRoundRobinProgress,
  maxRoundRobinRounds,
  resolveRoundRobinTarget,
} from "@/lib/round-robin";

async function ManageTournament({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getCurrentSession();
  if (!session) redirect("/connexion");

  const [tournament, liveBracket] = await Promise.all([
    getTournamentBySlug(slug),
    getTournamentBracket(slug),
  ]);
  if (!tournament) notFound();
  if (tournament.organizerId !== session.user.id) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Accès refusé</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>Seul l&apos;organisateur de ce tournoi peut accéder à cette page.</p>
          <Button asChild variant="outline">
            <Link href={`/tournois/${tournament.slug}`}>Voir le tournoi</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const locked = Boolean(tournament.bracketGeneratedAt) || tournament.status !== "open";
  const orderedParticipants = [...tournament.participants].sort(
    (a, b) =>
      (a.seed ?? Number.MAX_SAFE_INTEGER) - (b.seed ?? Number.MAX_SAFE_INTEGER) ||
      a.registeredAt.getTime() - b.registeredAt.getTime(),
  );
  const isRoundRobin = tournament.format === "round_robin";
  const rrMaxRounds = isRoundRobin ? maxRoundRobinRounds(tournament.participants.length) : 0;
  const rrTarget = isRoundRobin
    ? resolveRoundRobinTarget(tournament.roundRobinRounds, tournament.participants.length)
    : 0;
  const rrProgress = isRoundRobin && liveBracket
    ? getRoundRobinProgress(
        liveBracket.matches.map((m) => ({ round: m.round, status: m.status })),
        rrTarget,
      )
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tournament.status} />
            <Badge variant="outline">{FORMAT_LABELS[tournament.format]}</Badge>
            <BestOfBadge bestOf={tournament.bestOf} />
            {!isRoundRobin && (
              <BestOfBadge bestOf={tournament.finalsBestOf} className="border-orange-500/40 text-orange-300" />
            )}
            {tournament.isMajor && (
              <Badge variant="outline" className="border-orange-500/50 bg-orange-500/10 font-bold uppercase tracking-wider text-orange-300">
                Major · Points officiels
              </Badge>
            )}
            {tournament.customBracket && (
              <Badge variant="outline" className="border-orange-500/40 text-orange-300">
                Bracket personnalisé
              </Badge>
            )}
          </div>
          <h1 className="text-3xl font-bold">{tournament.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {session.user.role === "admin" && (
            <AdminMajorToggle
              tournamentId={tournament.id}
              isMajor={tournament.isMajor}
              format={tournament.format}
              status={tournament.status}
              pointsFinalized={Boolean(tournament.majorPointsFinalizedAt)}
            />
          )}
          <Button asChild variant="outline">
            <Link href={`/tournois/${tournament.slug}`}>Voir la page publique</Link>
          </Button>
        </div>
      </div>

      {locked && (
        <Card className="border-orange-500/30 bg-orange-500/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6 text-sm text-muted-foreground">
            <span>
              Ce tournoi est verrouillé : les réglages et les inscriptions ne peuvent plus être modifiés.
            </span>
            <Button asChild size="sm">
              <Link href={`/tournois/${tournament.slug}/bracket`}>Ouvrir le bracket</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {!locked && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Inscrire des joueurs</CardTitle>
              <CardDescription>
                Ajoute des comptes existants ou des invités en collant une liste de pseudos.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PlayerListField mode="manage" slug={tournament.slug} />
            </CardContent>
          </Card>

          {tournament.customBracket && (
            <Card className="border-orange-500/30">
              <CardHeader>
                <CardTitle className="text-lg">Placement personnalisé</CardTitle>
                <CardDescription>
                  Ajuste les affrontements du premier tour avant de démarrer l&apos;événement.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CustomBracketEditor
                  mode="manage"
                  slug={tournament.slug}
                  options={orderedParticipants.map((p) => ({
                    key: p.isGuest ? `${GUEST_PREFIX}${p.id}` : (p.userId ?? p.id),
                    displayName: p.displayName,
                  }))}
                  initialSlots={tournament.customBracketSlots ? JSON.parse(tournament.customBracketSlots) : []}
                />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Paramètres</CardTitle>
              <CardDescription>
                {tournament.participants.length}
                {tournament.unlimitedParticipants
                  ? " joueurs inscrits (sans limite)."
                  : ` / ${tournament.maxParticipants} joueurs inscrits.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TournamentForm
                isAdmin={session.user.role === "admin"}
                mode="edit"
                tournamentId={tournament.id}
                slug={tournament.slug}
                defaults={{
                  name: tournament.name,
                  description: tournament.description,
                  rules: tournament.rules,
                  format: tournament.format,
                  roundRobinRounds: tournament.roundRobinRounds,
                  bestOf: tournament.bestOf,
                  finalsBestOf: tournament.finalsBestOf,
                  unlimitedParticipants: tournament.unlimitedParticipants,
                  maxParticipants: tournament.maxParticipants,
                  platform: tournament.platform,
                  startDate: tournament.startDate,
                  registrationClosesAt: tournament.registrationClosesAt,
                  isMajor: tournament.isMajor,
                }}
              />
            </CardContent>
          </Card>

          <Card className="border-destructive/30">
            <CardHeader>
              <CardTitle className="text-lg text-destructive">Zone dangereuse</CardTitle>
              <CardDescription>
                Annuler le tournoi ferme les inscriptions ; la suppression efface aussi les inscriptions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrganizerActions tournamentId={tournament.id} />
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Bracket</CardTitle>
          <CardDescription>
            {locked
              ? "L'événement est démarré : état du bracket en lecture seule ci-dessous. Ouvre le bracket pour saisir les scores."
              : "Mélange le placement des joueurs puis démarre l'événement pour générer le bracket."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          {isRoundRobin && tournament.participants.length >= 2 && (
            <RoundRobinRoundsControl
              slug={tournament.slug}
              rounds={tournament.roundRobinRounds}
              maxRounds={rrMaxRounds}
              completedRounds={rrProgress?.completedRounds ?? 0}
              started={locked}
              closed={tournament.status === "completed" || tournament.status === "cancelled"}
            />
          )}
          <BracketStartControls
            slug={tournament.slug}
            participants={orderedParticipants.map((p) => ({ id: p.id, displayName: p.displayName }))}
            started={locked}
            customBracket={tournament.customBracket}
          />
          <p>
            Liste des inscrits :{" "}
            {orderedParticipants.map((p) => p.displayName).join(", ") ||
              "aucun pour le moment"}
            .
          </p>
          <div className="space-y-3 border-t border-border/60 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {locked ? "État du bracket (lecture seule)" : "Aperçu du bracket (lecture seule)"}
            </p>
            <BracketPreview
              tournament={tournament}
              participants={orderedParticipants.map((p) => ({
                id: p.isGuest ? `${GUEST_PREFIX}${p.id}` : (p.userId ?? p.id),
                username: p.username,
                displayName: p.displayName,
              }))}
              liveData={tournament.bracketGeneratedAt ? liveBracket : null}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ManageTournamentPage(props: PageProps<"/organiser/[slug]">) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <Link href="/mes-tournois" className="text-sm text-muted-foreground hover:text-foreground">
          ← Mes tournois
        </Link>
        <div className="mt-6">
          <Suspense fallback={<p className="text-muted-foreground">Chargement...</p>}>
            <ManageTournament params={props.params} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
