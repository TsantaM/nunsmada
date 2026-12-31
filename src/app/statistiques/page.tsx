import { Suspense } from "react";
import { BarChart3 } from "lucide-react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { CharacterUsageBoard } from "@/components/stats/character-usage-board";
import { getCharacterUsage } from "@/lib/queries/character-usage";

async function UsageSection({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string }>;
}) {
  const { periode } = await searchParams;
  const data = await getCharacterUsage(periode);
  return <CharacterUsageBoard data={data} />;
}

export default function StatistiquesPage(props: {
  searchParams: Promise<{ periode?: string }>;
}) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <div className="mb-6 space-y-2">
          <h1 className="flex items-center gap-2.5 text-3xl font-bold">
            <BarChart3 className="h-7 w-7 text-orange-400" />
            Statistiques d&apos;usage
          </h1>
          <p className="text-sm text-muted-foreground">
            Quels personnages les joueurs alignent-ils en tournoi, et sur quelle période ?
          </p>
        </div>
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Chargement des statistiques d&apos;usage...</p>
          }
        >
          <UsageSection searchParams={props.searchParams} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
