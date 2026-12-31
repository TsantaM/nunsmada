import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, CalendarDays, Medal, Shield, Sparkles, Swords, Trophy } from "lucide-react";
import { CharacterPortrait } from "@/components/character/character-portrait";
import { PublicLineups } from "@/components/character/public-lineups";
import { formatPointsYear } from "@/lib/points";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PlatformBadge } from "@/components/shared/platform-badge";
import { RoleBadge } from "@/components/shared/role-badge";
import { StatusBadge } from "@/components/tournoi/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPlayerProfile } from "@/lib/queries/stats";
import { getPlayerCharactersByUsername } from "@/lib/queries/characters";
import { getUserRole } from "@/lib/roles";
import { formatDate } from "@/lib/utils";
import { formatBestOf } from "@/lib/best-of";
import { FORMAT_LABELS } from "@/components/shared/labels";

const PODIUM_BADGE_STYLES: Record<1 | 2 | 3, string> = {
  1: "border-amber-400/50 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20",
  2: "border-slate-300/40 bg-slate-300/10 text-slate-200 hover:bg-slate-300/20",
  3: "border-orange-600/50 bg-orange-600/15 text-orange-300 hover:bg-orange-600/25",
};

async function PlayerProfile({ params }: { params: Promise<{ pseudo: string }> }) {
  const { pseudo } = await params;
  const player = await getPlayerProfile(pseudo);
  if (!player) notFound();

  const role = getUserRole(player);
  const characters = role === "player" ? await getPlayerCharactersByUsername(player.username) : null;

  return (
    <div className="space-y-6">
      <Card className="border-orange-500/30 bg-gradient-to-r from-orange-500/10 via-card to-violet-600/10">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-violet-600 text-2xl font-black text-white">
                {player.pseudo.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <CardTitle className="text-2xl">{player.displayName}</CardTitle>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <RoleBadge role={role} />
                  {role === "player" && <PlatformBadge platform={player.platform} />}
                  {player.team && (
                    <Link
                      href={`/equipes/${player.team.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-xs font-medium text-orange-300 hover:bg-orange-500/20"
                    >
                      <Shield className="h-3 w-3" />
                      {player.team.name} · {player.team.tag}
                    </Link>
                  )}
                  <span className="text-xs text-muted-foreground">
                    Membre depuis {new Date(player.memberSince).toLocaleDateString("fr-MG")}
                  </span>
                </div>
              </div>
            </div>
            {characters && characters.mains.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {characters.mains.map((character) => (
                  <div key={character.id} title={character.name}>
                    <CharacterPortrait
                      character={character}
                      size="lg"
                      className="ring-2 ring-orange-500/40"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {player.podiums.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
              {player.podiums.map((badge) => (
                <Link
                  key={`${badge.tournamentSlug}-${badge.year}`}
                  href={`/tournois/${badge.tournamentSlug}`}
                  title={`${badge.label} · ${formatDate(badge.startDate)}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${PODIUM_BADGE_STYLES[badge.rank]}`}
                >
                  {badge.rank === 1 ? (
                    <Trophy className="h-3 w-3" />
                  ) : badge.rank === 2 ? (
                    <Medal className="h-3 w-3" />
                  ) : (
                    <Award className="h-3 w-3" />
                  )}
                  {badge.label}
                </Link>
              ))}
            </div>
          )}
        </CardHeader>
      </Card>

      {role === "player" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {[
              { icon: Trophy, label: "Tournois inscrits", value: player.stats.tournamentsRegistered },
              { icon: Swords, label: "Tournois joués", value: player.stats.tournamentsPlayed },
              { icon: Medal, label: "Matchs joués", value: player.stats.matchesPlayed },
              { icon: Trophy, label: "Victoires", value: player.stats.wins },
              {
                icon: CalendarDays,
                label: "Taux de victoire",
                value: player.stats.winRate === null ? "—" : `${Math.round(player.stats.winRate * 100)}%`,
              },
              {
                icon: Sparkles,
                label: `Points Major ${player.majorPoints.currentYear}`,
                value: player.majorPoints.years.find((y) => y.year === player.majorPoints.currentYear)?.totalPoints ?? 0,
              },
            ].map((item) => (
              <Card key={item.label}>
                <CardContent className="flex items-center gap-3 pt-6">
                  <item.icon className="h-5 w-5 text-orange-400" />
                  <div>
                    <p className="text-2xl font-bold">{item.value}</p>
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {characters && <PublicLineups lineups={characters.lineups} />}

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-orange-500/30">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-orange-400" />
                  Points Major par saison
                </CardTitle>
              </CardHeader>
              <CardContent>
                {player.majorPoints.years.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aucun Major terminé pour le moment.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {player.majorPoints.years.map((entry) => (
                      <li key={entry.year} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="font-medium">{formatPointsYear(entry.year)}</p>
                          <p className="text-xs text-muted-foreground">
                            {entry.majorsPlayed} Major{entry.majorsPlayed > 1 ? "s" : ""}
                          </p>
                        </div>
                        <span className="font-mono text-lg font-bold text-orange-300">
                          {entry.totalPoints} pts
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-orange-400" />
                  Détail des Majors
                </CardTitle>
              </CardHeader>
              <CardContent>
                {player.majorPoints.awards.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aucun point Major attribué pour le moment.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {player.majorPoints.awards.map((award) => (
                      <li
                        key={`${award.tournamentSlug}-${award.year}`}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                      >
                        <div className="space-y-1">
                          <Link
                            href={`/tournois/${award.tournamentSlug}`}
                            className="font-medium hover:text-orange-400"
                          >
                            {award.tournamentName}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(award.startDate)} · Rang #{award.rank} · Matchs{" "}
                            {award.matchPoints} + Bonus {award.placementBonus}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-orange-300">
                          +{award.totalPoints} pts
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Historique des tournois</CardTitle>
            </CardHeader>
            <CardContent>
              {player.history.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune inscription pour le moment.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {player.history.map((entry) => (
                    <li
                      key={entry.tournamentSlug}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div className="space-y-1">
                        <Link
                          href={`/tournois/${entry.tournamentSlug}`}
                          className="font-medium hover:text-orange-400"
                        >
                          {entry.tournamentName}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(entry.startDate)} · {formatBestOf(entry.bestOf)}
                          {entry.seed ? ` · Seed #${entry.seed}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={entry.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Tournois organisés</CardTitle>
          </CardHeader>
          <CardContent>
            {player.organized.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun tournoi organisé pour le moment.</p>
            ) : (
              <ul className="divide-y divide-border">
                {player.organized.map((entry) => (
                  <li
                    key={entry.tournamentSlug}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="space-y-1">
                      <Link
                        href={`/tournois/${entry.tournamentSlug}`}
                        className="font-medium hover:text-orange-400"
                      >
                        {entry.tournamentName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(entry.startDate)} · {FORMAT_LABELS[entry.format]}
                      </p>
                    </div>
                    <StatusBadge status={entry.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function PublicPlayerPage(props: PageProps<"/joueurs/[pseudo]">) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <Link href="/tournois" className="text-sm text-muted-foreground hover:text-foreground">
          ← Retour aux tournois
        </Link>
        <div className="mt-6">
          <Suspense fallback={<p className="text-muted-foreground">Chargement du profil...</p>}>
            <PlayerProfile params={props.params} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
