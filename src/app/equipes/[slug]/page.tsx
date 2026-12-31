import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Shield, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { TeamManagePanel } from "@/components/team/team-manage-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth-guards";
import { getTeamBySlug } from "@/lib/queries/teams";
import { getUserRole } from "@/lib/roles";

async function TeamDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [team, session] = await Promise.all([getTeamBySlug(slug), getCurrentSession()]);
  if (!team) notFound();

  const isMember =
    Boolean(session) &&
    getUserRole(session?.user) === "player" &&
    team.members.some((m) => m.userId === session?.user.id);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12">
      <Link href="/equipes" className="text-sm text-muted-foreground hover:text-foreground">
        ← Toutes les équipes
      </Link>

      <Card className="border-orange-500/30">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-violet-600">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-2xl">{team.name}</CardTitle>
                <Badge
                  variant="outline"
                  className="border-orange-500/40 font-mono text-sm text-orange-300"
                >
                  {team.tag}
                </Badge>
              </div>
              <CardDescription className="mt-1">
                {team.members.length} membre{team.members.length > 1 ? "s" : ""}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-4 w-4 text-orange-400" />
            Membres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {team.members.map((member) => (
              <li key={member.userId} className="flex items-center justify-between gap-3 py-2.5">
                <Link
                  href={`/joueurs/${member.username}`}
                  className="font-medium hover:text-orange-400 hover:underline"
                >
                  {member.displayName}
                </Link>
                <span className="text-xs text-muted-foreground">@{member.username}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {isMember && <TeamManagePanel teamSlug={team.slug} />}
    </div>
  );
}

export default function TeamDetailPage(props: PageProps<"/equipes/[slug]">) {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<p className="p-12 text-center text-muted-foreground">Chargement...</p>}>
          <TeamDetail params={props.params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
