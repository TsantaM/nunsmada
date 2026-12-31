import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BrandLogo } from "@/components/layout/brand-logo";
import { TournamentCard } from "@/components/tournoi/tournament-card";
import { LeaderboardPreview } from "@/components/shared/leaderboard-preview";
import { getMajorLeaderboard } from "@/lib/queries/major-points";
import { getTournaments } from "@/lib/queries/tournaments";
import { getCurrentSession } from "@/lib/auth-guards";
import { getUserRole } from "@/lib/roles";

async function UpcomingTournaments() {
  const [tournaments, session] = await Promise.all([
    getTournaments({ status: "open", format: "all", platform: "all" }),
    getCurrentSession(),
  ]);
  const top = tournaments.slice(0, 3);
  if (top.length === 0) return null;
  const isAdmin = getUserRole(session?.user) === "admin";

  return (
    <section className="mt-12 space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Inscriptions ouvertes</h2>
          <p className="text-sm text-muted-foreground">Rejoins un tournoi en un clic.</p>
        </div>
        <Link href="/tournois" className="text-sm font-medium text-orange-400 hover:underline">
          Voir tout <ArrowRight className="inline h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {top.map((tournament) => (
          <TournamentCard key={tournament.id} tournament={tournament} isAdmin={isAdmin} />
        ))}
      </div>
    </section>
  );
}

async function CurrentLeaderboard() {
  const { year, entries } = await getMajorLeaderboard();
  return (
    <section className="mt-12">
      <LeaderboardPreview entries={entries} year={year} />
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16">
        <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-orange-500/10 via-card to-violet-600/10 p-10 md:p-16">
          <div className="relative z-10 max-w-2xl space-y-6">
            <BrandLogo size="xl" priority />
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-orange-300">
              <Swords className="h-3.5 w-3.5" /> Communauté e-sport · Madagascar
            </div>
            <h1 className="text-4xl font-black tracking-tight md:text-6xl">
              Le combat commence <span className="text-orange-400">ici</span>.
            </h1>
            <p className="text-lg text-muted-foreground">
              Tournois, brackets et classements pour <strong>Naruto x Boruto: Ultimate Ninja Storm Connections</strong>.
              Inscris ton pseudo, choisis ta plateforme et grimpe dans l&apos;arbre.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/inscription">
                <Button size="lg">Créer mon profil joueur <ArrowRight className="h-4 w-4" /></Button>
              </Link>
              <Link href="/connexion">
                <Button size="lg" variant="outline">Déjà joueur ? Se connecter</Button>
              </Link>
            </div>
          </div>
        </section>

        <Suspense fallback={null}>
          <CurrentLeaderboard />
        </Suspense>

        <Suspense fallback={null}>
          <UpcomingTournaments />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
