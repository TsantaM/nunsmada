import { Suspense } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LeaderboardTable } from "@/components/shared/leaderboard-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth-guards";
import { getMajorLeaderboard } from "@/lib/queries/major-points";
import { formatPointsYear } from "@/lib/points";
import { getUserRole } from "@/lib/roles";
import { formatPlayerDisplayName } from "@/lib/team-names";

async function Leaderboard({ year }: { year?: number }) {
  const [{ year: selectedYear, availableYears, entries }, session] = await Promise.all([
    getMajorLeaderboard(year),
    getCurrentSession(),
  ]);
  const currentPlayer =
    session && getUserRole(session.user) === "player"
      ? {
          userId: session.user.id,
          displayName: formatPlayerDisplayName(
            session.user.displayUsername ?? session.user.name,
            session.user.teamTag,
          ),
        }
      : null;

  return (
    <Card className="border-orange-500/30">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-4 w-4 text-orange-400" />
            Classement Major · {formatPointsYear(selectedYear)}
          </CardTitle>
          <CardDescription>
            Total cumulé des points des Majors terminés durant l&apos;année civile.
          </CardDescription>
        </div>
        {availableYears.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {availableYears.map((y) => (
              <Link
                key={y}
                href={`/points?annee=${y}`}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  y === selectedYear
                    ? "border-orange-500/60 bg-orange-500/15 text-orange-300"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {y}
              </Link>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aucun joueur inscrit pour cette saison.
          </p>
        ) : (
          <LeaderboardTable entries={entries} currentPlayer={currentPlayer} />
        )}
      </CardContent>
    </Card>
  );
}

async function LeaderboardSection({ searchParams }: { searchParams: Promise<{ annee?: string }> }) {
  const { annee } = await searchParams;
  const year = annee && /^\d{4}$/.test(annee) ? Number(annee) : undefined;
  return <Leaderboard year={year} />;
}

export default function PointsPage(props: { searchParams: Promise<{ annee?: string }> }) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <div className="mb-6 space-y-2">
          <h1 className="text-3xl font-bold">Points Major</h1>
          <p className="text-sm text-muted-foreground">
            Le circuit officiel NUNSMADA : cumul annuel des points des événements labellisés Major.
          </p>
        </div>
        <div className="space-y-6">
          <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement du classement...</p>}>
            <LeaderboardSection searchParams={props.searchParams} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
