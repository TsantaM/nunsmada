import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Trophy } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { StatusBadge } from "@/components/tournoi/status-badge";
import { TournamentCard } from "@/components/tournoi/tournament-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth-guards";
import { getTournamentsForUser } from "@/lib/queries/tournaments";
import { canOrganize, getUserRole } from "@/lib/roles";
import { formatDate } from "@/lib/utils";
import { formatBestOf } from "@/lib/best-of";
import { FORMAT_LABELS } from "@/components/shared/labels";

export const metadata = { title: "Mes tournois" };

async function MyTournamentsContent() {
  const session = await getCurrentSession();
  if (!session) redirect("/connexion");

  const { organized, registered } = await getTournamentsForUser(session.user.id);
  const isOrganizerRole = canOrganize(getUserRole(session.user));

  return (
    <div className="space-y-10">
      {(isOrganizerRole || organized.length > 0) && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Tournois que j&apos;organise</h2>
              <p className="text-sm text-muted-foreground">{organized.length} tournoi(s)</p>
            </div>
            {isOrganizerRole && (
              <Button asChild>
                <Link href="/organiser/nouveau">
                  <Plus className="h-4 w-4" /> Créer un tournoi
                </Link>
              </Button>
            )}
          </div>
          {organized.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                <Trophy className="h-6 w-6" />
                Tu n&apos;as pas encore organisé de tournoi.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {organized.map((tournament) => (
                <Card key={tournament.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/tournois/${tournament.slug}`}
                          className="font-medium hover:text-orange-400"
                        >
                          {tournament.name}
                        </Link>
                        <StatusBadge status={tournament.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(tournament.startDate)} ·{" "}
                        {tournament.unlimitedParticipants
                          ? `${tournament.participantCount} inscrits (sans limite)`
                          : `${tournament.participantCount} / ${tournament.maxParticipants} inscrits`}{" "}
                        ·{" "}
                        {FORMAT_LABELS[tournament.format]} · {formatBestOf(tournament.bestOf)}{tournament.format !== "round_robin" ? ` / finales ${formatBestOf(tournament.finalsBestOf)}` : ""}
                      </p>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/organiser/${tournament.slug}`}>Gérer</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {(!isOrganizerRole || registered.length > 0) && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Tournois auxquels je participe</h2>
            <p className="text-sm text-muted-foreground">{registered.length} inscription(s)</p>
          </div>
          {registered.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
                <Trophy className="h-6 w-6" />
                Tu n&apos;es inscrit à aucun tournoi.
                <Button asChild variant="outline" size="sm" className="mt-2">
                  <Link href="/tournois">Découvrir les tournois</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {registered.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function MyTournamentsPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <h1 className="mb-8 text-3xl font-bold">Mes tournois</h1>
        <Suspense fallback={<p className="text-muted-foreground">Chargement...</p>}>
          <MyTournamentsContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
