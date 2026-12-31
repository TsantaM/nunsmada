import { Suspense } from "react";
import Link from "next/link";
import { Plus, Trophy } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { TournamentCard } from "@/components/tournoi/tournament-card";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth-guards";
import { getTournaments } from "@/lib/queries/tournaments";
import { canOrganize, getUserRole } from "@/lib/roles";
import { tournamentFiltersSchema, type TournamentFilters } from "@/lib/validations/tournament";

export const metadata = { title: "Tournois" };

const FILTERS = [
  {
    key: "status" as const,
    label: "Statut",
    options: [
      { value: "all", label: "Tous" },
      { value: "open", label: "Ouverts" },
      { value: "in_progress", label: "En cours" },
      { value: "completed", label: "Terminés" },
    ],
  },
  {
    key: "format" as const,
    label: "Format",
    options: [
      { value: "all", label: "Tous" },
      { value: "single_elimination", label: "Single Elim." },
      { value: "double_elimination", label: "Double Elim." },
      { value: "round_robin", label: "Round Robin" },
    ],
  },
  {
    key: "platform" as const,
    label: "Plateforme",
    options: [
      { value: "all", label: "Toutes" },
      { value: "pc", label: "PC" },
      { value: "ps", label: "PS" },
      { value: "xbox", label: "Xbox" },
      { value: "switch", label: "Switch" },
    ],
  },
];

function buildHref(filters: TournamentFilters, key: keyof TournamentFilters, value: string) {
  const params = new URLSearchParams();
  const next = { ...filters, [key]: value };
  for (const [k, v] of Object.entries(next)) {
    if (v && v !== "all") params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `/tournois?${qs}` : "/tournois";
}

async function TournamentList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const parsed = tournamentFiltersSchema.safeParse({
    status: typeof raw.status === "string" ? raw.status : undefined,
    format: typeof raw.format === "string" ? raw.format : undefined,
    platform: typeof raw.platform === "string" ? raw.platform : undefined,
  });
  const filters: TournamentFilters = parsed.success
    ? parsed.data
    : { status: "all", format: "all", platform: "all" };

  const [tournaments, session] = await Promise.all([
    getTournaments(filters),
    getCurrentSession(),
  ]);
  const role = getUserRole(session?.user);
  const showCreateButton = canOrganize(role);

  return (
    <>
      {showCreateButton && (
        <div className="mb-6 flex justify-end">
          <Button asChild>
            <Link href="/organiser/nouveau">
              <Plus className="h-4 w-4" /> Organiser un tournoi
            </Link>
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-4 rounded-xl border border-border bg-card/60 p-4">
        {FILTERS.map((group) => (
          <div key={group.key} className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group.label}
            </span>
            {group.options.map((option) => {
              const active = filters[group.key] === option.value;
              return (
                <Link
                  key={option.value}
                  href={buildHref(filters, group.key, option.value)}
                  className={
                    active
                      ? "rounded-md bg-orange-500/20 px-2.5 py-1 text-xs font-medium text-orange-300 ring-1 ring-orange-500/40"
                      : "rounded-md px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  }
                >
                  {option.label}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {tournaments.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <Trophy className="h-8 w-8 text-muted-foreground" />
          <p className="font-medium">Aucun tournoi ne correspond à ces filtres.</p>
          <p className="text-sm text-muted-foreground">Sois le premier à lancer une compétition !</p>
          {showCreateButton && (
            <Button asChild className="mt-2">
              <Link href="/organiser/nouveau">
                <Plus className="h-4 w-4" /> Créer un tournoi
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((tournament) => (
            <TournamentCard
              key={tournament.id}
              tournament={tournament}
              isAdmin={role === "admin"}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function TournamentsPage(props: PageProps<"/tournois">) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Tournois</h1>
            <p className="mt-1 text-muted-foreground">
              Les compétitions de la communauté NUNSMADA, ouvertes à tous les joueurs.
            </p>
          </div>
        </div>
        <Suspense fallback={<p className="text-muted-foreground">Chargement des tournois...</p>}>
          <TournamentList searchParams={props.searchParams} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
