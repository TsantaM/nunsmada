import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { BracketView } from "@/components/tournoi/bracket-view";
import { getCurrentSession } from "@/lib/auth-guards";
import { getUserRole } from "@/lib/roles";
import { getTournamentBracket } from "@/lib/queries/brackets";

async function BracketContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, session] = await Promise.all([
    getTournamentBracket(slug),
    getCurrentSession(),
  ]);
  if (!data || !data.tournament.bracketGeneratedAt) notFound();

  return (
    <Suspense fallback={<p className="text-muted-foreground">Chargement du classement...</p>}>
      <BracketView
        data={data}
        isOrganizer={session?.user.id === data.tournament.organizerId}
        isAdmin={getUserRole(session?.user) === "admin"}
      />
    </Suspense>
  );
}

export default function BracketPage(props: PageProps<"/tournois/[slug]/bracket">) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-6 sm:px-4 sm:py-10">
        <Suspense fallback={<p className="text-muted-foreground">Chargement du bracket...</p>}>
          <BracketContent params={props.params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
