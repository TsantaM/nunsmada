import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { TournamentForm } from "@/components/tournoi/tournament-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth-guards";
import { canOrganize, getUserRole } from "@/lib/roles";

export const metadata = { title: "Créer un tournoi" };

async function CreateTournamentContent() {
  const session = await getCurrentSession();
  if (!session) redirect("/connexion");

  if (!canOrganize(getUserRole(session.user))) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Création réservée aux organisateurs</CardTitle>
          <CardDescription>
            Ton compte joueur te permet de t&apos;inscrire aux tournois de la communauté. La création
            d&apos;événements sera ouverte aux joueurs sous certaines conditions prochainement.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/tournois">Découvrir les tournois</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Nouveau tournoi</CardTitle>
        <CardDescription>
          Configure ton événement. Les joueurs pourront s&apos;inscrire en un clic dès sa création.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <TournamentForm mode="create" isAdmin={getUserRole(session.user) === "admin"} />
      </CardContent>
    </Card>
  );
}

export default function CreateTournamentPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <Link href="/mes-tournois" className="text-sm text-muted-foreground hover:text-foreground">
          ← Mes tournois
        </Link>
        <div className="mt-6">
          <Suspense fallback={<p className="text-muted-foreground">Chargement...</p>}>
            <CreateTournamentContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
