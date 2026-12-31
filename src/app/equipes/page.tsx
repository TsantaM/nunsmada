import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Shield, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CreateTeamForm } from "@/components/team/create-team-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth-guards";
import { getMyTeam, getTeamsDirectory } from "@/lib/queries/teams";
import { getUserRole } from "@/lib/roles";

export const metadata = { title: "Équipes" };

async function TeamsContent() {
  const session = await getCurrentSession();
  const role = getUserRole(session?.user);
  const [teams, myTeam] = await Promise.all([
    getTeamsDirectory(),
    session && role === "player" ? getMyTeam(session.user.id) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Équipes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Regroupe-toi sous un nom complet et un diminutif affiché devant ton pseudo dans les
          tournois et les brackets.
        </p>
      </div>

      {role === "player" && (
        <Card className="border-orange-500/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-orange-400" />
              {myTeam ? "Mon équipe" : "Créer une équipe"}
            </CardTitle>
            <CardDescription>
              {myTeam
                ? "Tu es membre d'une équipe. Seuls les joueurs sans équipe peuvent en créer une nouvelle."
                : "Réservé aux joueurs qui ne sont pas encore dans une équipe."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {myTeam ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="border-orange-500/40 font-mono text-orange-300">
                    {myTeam.tag}
                  </Badge>
                  <div>
                    <p className="font-semibold">{myTeam.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {myTeam.members.length} membre{myTeam.members.length > 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/equipes/${myTeam.slug}`}>
                    Gérer l&apos;équipe <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            ) : (
              <CreateTeamForm />
            )}
          </CardContent>
        </Card>
      )}

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-orange-400" />
          <h2 className="text-xl font-bold">Toutes les équipes ({teams.length})</h2>
        </div>
        {teams.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            Aucune équipe pour le moment.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {teams.map((team) => (
              <Card key={team.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="border-orange-500/40 font-mono text-orange-300"
                      >
                        {team.tag}
                      </Badge>
                      <CardTitle className="text-lg">
                        <Link href={`/equipes/${team.slug}`} className="hover:text-orange-400">
                          {team.name}
                        </Link>
                      </CardTitle>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {team.members.length} membre{team.members.length > 1 ? "s" : ""}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {team.members.map((member) => (
                      <Link
                        key={member.userId}
                        href={`/joueurs/${member.username}`}
                        className="rounded border border-border/60 bg-muted/30 px-2 py-0.5 text-xs font-medium hover:border-orange-500/40 hover:text-orange-300"
                      >
                        {member.displayName}
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function TeamsPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12">
        <Suspense fallback={<p className="text-muted-foreground">Chargement des équipes...</p>}>
          <TeamsContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
