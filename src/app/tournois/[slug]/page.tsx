import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Gamepad2, Shield, Swords, Trophy, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { StatusBadge } from "@/components/tournoi/status-badge";
import { BestOfBadge } from "@/components/tournoi/best-of-badge";
import { RegistrationButton } from "@/components/tournoi/registration-button";
import { ShareTournamentButton } from "@/components/tournoi/share-tournament-button";
import { FinalStandings } from "@/components/tournoi/final-standings";
import { AdminMajorToggle } from "@/components/tournoi/admin-major-toggle";
import { BracketPreview } from "@/components/tournoi/bracket-preview";
import { GUEST_PREFIX } from "@/lib/player-names";
import { PlatformBadge } from "@/components/shared/platform-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth-guards";
import { getTournamentBySlug, isRegistrationClosed } from "@/lib/queries/tournaments";
import { getTournamentBracket } from "@/lib/queries/brackets";
import { computeFinalStandings, computeRoundRobinStandings } from "@/lib/standings";
import { formatRoundRobinRounds } from "@/lib/round-robin";
import { getMajorPointAwards } from "@/lib/major-points";
import { canRegister, getUserRole } from "@/lib/roles";
import { FORMAT_LABELS, PLATFORM_RESTRICTION_LABELS } from "@/components/shared/labels";
import { formatDate } from "@/lib/utils";
import { formatBestOf } from "@/lib/best-of";
import { getTournamentShareUrl } from "@/lib/site-url";
import type { Platform } from "@/db/schema/shared";

async function TournamentDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [tournament, session] = await Promise.all([
    getTournamentBySlug(slug),
    getCurrentSession(),
  ]);
  if (!tournament) notFound();

  const bracket = tournament.bracketGeneratedAt ? await getTournamentBracket(slug) : null;
  const awards =
    tournament.isMajor && tournament.status === "completed"
      ? await getMajorPointAwards(tournament.id)
      : undefined;
  const standings = tournament.status === "completed" && bracket
    ? tournament.format === "round_robin"
      ? computeRoundRobinStandings(bracket.matches, bracket.participants)
      : computeFinalStandings(
          bracket.matches,
          bracket.participants,
          bracket.upperRounds,
          bracket.tournament.format,
          awards,
        )
    : [];

  const isRegistered = tournament.participants.some((p) => p.userId === session?.user.id);
  const isFull =
    !tournament.unlimitedParticipants &&
    tournament.participants.length >= tournament.maxParticipants;
  const registrationClosed = isRegistrationClosed(tournament);
  const role = getUserRole(session?.user);
  const canJoin = canRegister(role);
  const platform = (session?.user.platform ?? "pc") as Platform;
  const platformMismatch =
    tournament.platform !== "all" && tournament.platform !== platform;

  let disabledReason: string | undefined;
  if (!canJoin) disabledReason = "Les organisateurs ne peuvent pas s'inscrire aux tournois.";
  else if (registrationClosed) disabledReason = "Les inscriptions sont fermées.";
  else if (!isRegistered && isFull) disabledReason = "Le tournoi est complet.";
  else if (!isRegistered && platformMismatch) {
    disabledReason = "Ce tournoi est réservé aux joueurs sur une autre plateforme.";
  }
  const shareUrl = getTournamentShareUrl(tournament.slug);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tournament.status} />
            {tournament.isMajor && (
              <Badge variant="outline" className="border-orange-500/50 bg-orange-500/10 font-bold uppercase tracking-wider text-orange-300">
                Major · Points officiels
              </Badge>
            )}
            <Badge variant="outline">{FORMAT_LABELS[tournament.format]}</Badge>
            <BestOfBadge bestOf={tournament.bestOf} />
            <BestOfBadge bestOf={tournament.finalsBestOf} className="border-orange-500/40 text-orange-300" />
            {tournament.customBracket && (
              <Badge variant="outline" className="border-orange-500/40 text-orange-300">
                Bracket personnalisé
              </Badge>
            )}
          </div>
          <h1 className="text-3xl font-bold">{tournament.name}</h1>
          {tournament.description && (
            <p className="max-w-3xl text-muted-foreground">{tournament.description}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ShareTournamentButton shareUrl={shareUrl} title={tournament.name} />
          {session?.user.id === tournament.organizerId && (
            <Button asChild variant="outline">
              <Link href={`/organiser/${tournament.slug}`}>Gérer le tournoi</Link>
            </Button>
          )}
          {role === "admin" && (
            <AdminMajorToggle
              tournamentId={tournament.id}
              isMajor={tournament.isMajor}
              format={tournament.format}
              status={tournament.status}
              pointsFinalized={Boolean(tournament.majorPointsFinalizedAt)}
            />
          )}
        </div>
      </div>

      {standings.length > 0 && <FinalStandings standings={standings} isMajor={tournament.isMajor} />}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informations</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 text-orange-400" />
                <span className="text-muted-foreground">Jeu :</span>
                <span>{tournament.game}</span>
              </div>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-orange-400" />
                <span className="text-muted-foreground">Début :</span>
                <span>{formatDate(tournament.startDate)}</span>
              </div>
              {tournament.registrationClosesAt && (
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-orange-400" />
                  <span className="text-muted-foreground">Clôture :</span>
                  <span>{formatDate(tournament.registrationClosesAt)}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-orange-400" />
                <span className="text-muted-foreground">Plateforme :</span>
                <span>{PLATFORM_RESTRICTION_LABELS[tournament.platform] ?? tournament.platform}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Swords className="h-4 w-4 text-orange-400" />
                <span className="text-muted-foreground">Format des manches :</span>
                <span>
                  {formatBestOf(tournament.bestOf)}
                  {tournament.format === "round_robin" ? " pour chaque match" : " en phase normale"}
                </span>
                {tournament.format !== "round_robin" && (
                  <>
                    <span className="text-muted-foreground">/</span>
                    <span>{formatBestOf(tournament.finalsBestOf)} en finales</span>
                  </>
                )}
              </div>
              {tournament.format === "round_robin" && (
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-orange-400" />
                  <span className="text-muted-foreground">Tours :</span>
                  <span>
                    {formatRoundRobinRounds(
                      tournament.roundRobinRounds,
                      tournament.participants.length,
                    )}
                  </span>
                </div>
              )}
              {tournament.format === "double_elimination" && (
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-orange-400" />
                  <span className="text-muted-foreground">Grande Finale :</span>
                  <span>Reset (Winner 1 set · Loser 2 sets)</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-orange-400" />
                <span className="text-muted-foreground">Organisateur :</span>
                {tournament.organizerUsername ? (
                  <Link
                    href={`/joueurs/${tournament.organizerUsername}`}
                    className="text-orange-400 hover:underline"
                  >
                    {tournament.organizerName}
                  </Link>
                ) : (
                  <span>{tournament.organizerName}</span>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Participants (
                {tournament.unlimitedParticipants
                  ? `${tournament.participants.length} · sans limite`
                  : `${tournament.participants.length} / ${tournament.maxParticipants}`}
                )
              </CardTitle>
            </CardHeader>
            <CardContent>
              {tournament.participants.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun joueur inscrit pour le moment.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {tournament.participants.map((participant, index) => (
                    <li key={participant.id} className="flex items-center justify-between py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-xs font-mono text-muted-foreground">
                          #{participant.seed ?? index + 1}
                        </span>
                        {participant.username ? (
                          <Link
                            href={`/joueurs/${participant.username}`}
                            className="text-sm font-medium hover:text-orange-400"
                          >
                            {participant.displayName}
                          </Link>
                        ) : (
                          <span className="flex items-center gap-1.5 text-sm font-medium">
                            {participant.displayName}
                            {participant.isGuest && (
                              <Badge variant="outline" className="border-sky-500/40 text-[10px] text-sky-300">
                                Invité
                              </Badge>
                            )}
                          </span>
                        )}
                      </div>
                      <PlatformBadge platform={participant.platform} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {bracket ? "Bracket" : "Aperçu du bracket"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BracketPreview
                tournament={tournament}
                participants={tournament.participants.map((p) => ({
                  id: p.isGuest ? `${GUEST_PREFIX}${p.id}` : (p.userId ?? p.id),
                  username: p.username,
                  displayName: p.displayName,
                }))}
                liveData={bracket}
              />
            </CardContent>
          </Card>

          {tournament.rules && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Règlement</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-wrap text-sm text-muted-foreground">
                {tournament.rules}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {canJoin ? (
            <Card className="border-orange-500/30">
              <CardHeader>
                <CardTitle className="text-base">Inscriptions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {tournament.unlimitedParticipants
                    ? `${tournament.participants.length} inscrits · places illimitées`
                    : `${tournament.participants.length} / ${tournament.maxParticipants} places prises`}
                </p>
                <RegistrationButton
                  tournamentId={tournament.id}
                  isLoggedIn={Boolean(session)}
                  isRegistered={isRegistered}
                  canRegister={!disabledReason}
                  disabledReason={disabledReason}
                />
                <p className="text-xs text-muted-foreground">
                  {tournament.format === "round_robin"
                    ? "L'organisateur révèle les tours un par un : les adversaires du tour suivant sont annoncés à la fin du tour en cours."
                    : "Le bracket sera généré par l'organisateur une fois les inscriptions closes."}
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-orange-500/30">
              <CardHeader>
                <CardTitle className="text-base">Espace organisateur</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  {tournament.unlimitedParticipants
                    ? `${tournament.participants.length} inscrits · places illimitées`
                    : `${tournament.participants.length} / ${tournament.maxParticipants} places prises`}
                </p>
                <p>Les organisateurs et administrateurs ne s&apos;inscrivent pas aux événements.</p>
                {session?.user.id === tournament.organizerId && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/organiser/${tournament.slug}`}>Gérer le tournoi</Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {bracket && (
            <Button asChild className="w-full sm:w-auto">
              <Link href={`/tournois/${tournament.slug}/bracket`}>Voir le bracket en plein écran</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TournamentPage(props: PageProps<"/tournois/[slug]">) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <Link href="/tournois" className="text-sm text-muted-foreground hover:text-foreground">
          ← Tous les tournois
        </Link>
        <div className="mt-6">
          <Suspense fallback={<p className="text-muted-foreground">Chargement du tournoi...</p>}>
            <TournamentDetail params={props.params} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
