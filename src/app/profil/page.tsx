import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Medal, Shield, Swords, Trophy, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ProfileForm } from "@/components/auth/profile-form";
import { PasswordForm } from "@/components/auth/password-form";
import { MainsPanel } from "@/components/character/mains-panel";
import { LineupsPanel } from "@/components/character/lineups-panel";
import { PlatformBadge } from "@/components/shared/platform-badge";
import { RoleBadge } from "@/components/shared/role-badge";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth-guards";
import { getPlayerProfile } from "@/lib/queries/stats";
import { getPlayerCharacters } from "@/lib/queries/characters";
import { getTournamentsForUser } from "@/lib/queries/tournaments";
import { getUserRole } from "@/lib/roles";
import { formatPlayerDisplayName } from "@/lib/team-names";
import type { Platform } from "@/db/schema/shared";

export const metadata = { title: "Mon profil" };

async function ProfileContent() {
  const session = await getCurrentSession();
  if (!session) redirect("/connexion");

  const role = getUserRole(session.user);
  const u = session.user as {
    name: string;
    username?: string | null;
    displayUsername?: string | null;
    platform?: string | null;
    teamTag?: string | null;
  };
  const rawName = u.displayUsername ?? u.name;
  const displayName = formatPlayerDisplayName(rawName, u.teamTag);

  const [profile, organized, characters] = await Promise.all([
    role === "player" && u.username ? getPlayerProfile(u.username) : Promise.resolve(null),
    role !== "player" ? getTournamentsForUser(session.user.id) : Promise.resolve(null),
    role === "player" ? getPlayerCharacters(session.user.id) : Promise.resolve(null),
  ]);

  const title =
    role === "admin"
      ? "Administration"
      : role === "organizer"
        ? "Espace organisateur"
        : "Espace joueur";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-12">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-muted-foreground">Bienvenue, {displayName}.</p>
      </div>

      <Card>
        <CardContent className="flex items-center gap-4 pt-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-violet-600 text-2xl font-black text-white">
            {rawName.slice(0, 1).toUpperCase()}
          </div>
          <div className="space-y-1">
            <p className="text-xl font-bold">{displayName}</p>
            <div className="flex flex-wrap items-center gap-2">
              <RoleBadge role={role} />
              {role === "player" && <PlatformBadge platform={(u.platform ?? "pc") as Platform} />}
              {u.username && (
                <Link href={`/joueurs/${u.username}`} className="text-xs text-orange-400 hover:underline">
                  Voir mon profil public
                </Link>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {role === "player" && (
        <Card className={u.teamTag ? "border-orange-500/30" : ""}>
          <CardContent className="flex flex-wrap items-center gap-3 pt-6">
            {u.teamTag ? (
              <>
                <Shield className="h-5 w-5 text-orange-400" />
                <div>
                  <p className="font-semibold">
                    Équipe : <span className="text-orange-300">{u.teamTag}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Ton diminutif apparaît devant ton pseudo dans les tournois et les brackets.
                  </p>
                </div>
                <Link
                  href="/equipes"
                  className="ml-auto text-xs font-medium text-orange-400 hover:underline"
                >
                  Voir mon équipe →
                </Link>
              </>
            ) : (
              <>
                <Users className="h-5 w-5 text-orange-400" />
                <div>
                  <p className="font-semibold">Aucune équipe</p>
                  <p className="text-xs text-muted-foreground">
                    Crée une équipe avec un nom complet et un diminutif, ou rejoins celle d&apos;un membre.
                  </p>
                </div>
                <Link
                  href="/equipes"
                  className="ml-auto text-xs font-medium text-orange-400 hover:underline"
                >
                  Créer ou voir les équipes →
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {role === "player" && characters && (
        <>
          <MainsPanel initialIds={characters.mains.map((c) => c.id)} />
          <LineupsPanel lineups={characters.lineups} />
        </>
      )}

      {role === "player" && profile && (
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Trophy, label: "Tournois inscrits", value: profile.stats.tournamentsRegistered },
            { icon: Swords, label: "Matchs joués", value: profile.stats.matchesPlayed },
            {
              icon: Medal,
              label: "Taux de victoire",
              value:
                profile.stats.winRate === null
                  ? "—"
                  : `${Math.round(profile.stats.winRate * 100)}%`,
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
      )}

      {role !== "player" && organized && (
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Trophy className="h-5 w-5 text-orange-400" />
            <div>
              <p className="text-2xl font-bold">{organized.organized.length}</p>
              <p className="text-xs text-muted-foreground">Tournois organisés</p>
            </div>
            <Link
              href="/mes-tournois"
              className="ml-auto text-xs font-medium text-orange-400 hover:underline"
            >
              Gérer mes tournois →
            </Link>
          </CardContent>
        </Card>
      )}

      <ProfileForm
        key={rawName}
        displayUsername={rawName}
        platform={(u.platform ?? "pc") as Platform}
        role={role}
      />
      <PasswordForm />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-muted-foreground">Chargement du profil...</div>}>
          <ProfileContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
