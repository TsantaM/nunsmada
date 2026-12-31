"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, ChevronRight, Search, Swords, Trophy, Users } from "lucide-react";
import { CharacterPortrait } from "@/components/character/character-portrait";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BrandLogo } from "@/components/layout/brand-logo";
import { UsagePeriodSelect } from "@/components/stats/usage-period-select";
import { characterMatchesQuery } from "@/lib/characters";
import type { CharacterUsageData, CharacterUsageEntry } from "@/lib/queries/character-usage";

function formatRate(rate: number): string {
  return `${rate.toFixed(2).replace(".", ",")} %`;
}

function ChartRow({
  entry,
  maxRate,
  onSelect,
}: {
  entry: CharacterUsageEntry;
  maxRate: number;
  onSelect: (entry: CharacterUsageEntry) => void;
}) {
  const width = maxRate > 0 ? Math.max(3, (entry.usageRate / maxRate) * 100) : 0;
  return (
    <button
      type="button"
      onClick={() => onSelect(entry)}
      title={`${entry.character.name} · ${formatRate(entry.usageRate)}`}
      className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
    >
      <span className="w-7 shrink-0 text-right font-mono text-[11px] font-bold text-orange-300">
        #{entry.rank}
      </span>
      <CharacterPortrait
        character={entry.character}
        size="md"
        className="h-10 w-10 rounded-md border-white/20 sm:h-11 sm:w-11"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[11px] font-bold uppercase tracking-wide text-white sm:text-xs">
            {entry.character.name}
          </span>
          <span className="shrink-0 font-mono text-xs font-bold text-white">
            {formatRate(entry.usageRate)}
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-400 via-rose-400 to-fuchsia-400 transition-all group-hover:brightness-110"
            style={{ width: `${width}%` }}
          />
        </div>
      </div>
    </button>
  );
}

/** Tableau de bord d'usage des personnages, inspiré des usage stats Pokémon. */
export function CharacterUsageBoard({ data }: { data: CharacterUsageData }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CharacterUsageEntry | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const entriesById = useMemo(
    () => new Map(data.entries.map((entry) => [entry.character.id, entry])),
    [data.entries],
  );

  function openCharacter(entry: CharacterUsageEntry) {
    setSelected(entry);
    setHistory([]);
  }

  function openPartner(partnerId: string) {
    const next = entriesById.get(partnerId);
    if (!next || !selected) return;
    setHistory((prev) => [...prev, selected.character.id]);
    setSelected(next);
  }

  function goBack() {
    const previousId = history[history.length - 1];
    const previous = previousId ? entriesById.get(previousId) : null;
    if (!previous) return;
    setHistory((prev) => prev.slice(0, -1));
    setSelected(previous);
  }

  const top = useMemo(() => data.entries.slice(0, 10), [data.entries]);
  const half = Math.ceil(top.length / 2);
  const leftColumn = top.slice(0, half);
  const rightColumn = top.slice(half);
  const maxRate = top[0]?.usageRate ?? 0;

  const filtered = useMemo(() => {
    if (!search.trim()) return data.entries;
    return data.entries.filter((entry) => characterMatchesQuery(entry.character, search));
  }, [data.entries, search]);

  return (
    <div className="space-y-6">
      {/* Bannière façon graphique d'usage Pokémon */}
      <div className="relative overflow-hidden rounded-xl border border-fuchsia-500/35 bg-gradient-to-r from-[#7D1174] via-[#B51446] to-[#2A1272] px-5 py-7 text-center shadow-xl shadow-fuchsia-950/30 sm:py-9">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.18),transparent_45%),radial-gradient(circle_at_85%_80%,rgba(249,115,22,0.22),transparent_45%)]" />
        <div className="relative flex justify-center">
          <BrandLogo size="md" />
        </div>
        <p className="relative mt-1 text-[10px] font-bold uppercase tracking-[0.28em] text-white/80 sm:text-xs">
          Ultimate Ninja Storm Connections
        </p>
        <h2 className="relative mt-1 text-2xl font-black uppercase tracking-[0.18em] text-white drop-shadow sm:text-4xl">
          Usage Stats
        </h2>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Personnages alignés dans les équipes renseignées à la saisie du score des combats terminés.
        </p>
        <UsagePeriodSelect period={data.period} periods={data.periods} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Équipes analysées", value: data.totalTeams, icon: Users },
          { label: "Combats", value: data.totalMatches, icon: Swords },
          { label: "Personnages vus", value: data.distinctCharacters, icon: BarChart3 },
          { label: "Tournois", value: data.totalTournaments, icon: Trophy },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-lg border border-border/70 bg-card/80 px-3.5 py-3"
          >
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
              <Icon className="h-3.5 w-3.5 text-orange-400" />
              <span className="truncate">{label}</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-foreground">{value}</p>
          </div>
        ))}
      </div>

      {data.entries.length === 0 ? (
        <Card className="border-border/70">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <BarChart3 className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-semibold">Aucune équipe enregistrée sur cette période</p>
            <p className="max-w-md text-xs text-muted-foreground">
              Les statistiques d&apos;usage se construisent à partir des équipes de personnages
              renseignées lors de la saisie du score d&apos;un combat dans un bracket.
            </p>
            <ButtonLink href="/tournois" />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden border-orange-500/30 bg-gradient-to-b from-card to-background">
            <CardHeader className="border-b border-border/60 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="h-4 w-4 text-orange-400" />
                Top 10 · Usage des personnages
              </CardTitle>
              <CardDescription>
                Part des équipes enregistrées qui alignent le personnage · cliquez sur une ligne pour le détail.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-x-6 gap-y-1 py-4 md:grid-cols-2">
              <div className="space-y-1">
                {leftColumn.map((entry) => (
                  <ChartRow
                    key={entry.character.id}
                    entry={entry}
                    maxRate={maxRate}
                    onSelect={openCharacter}
                  />
                ))}
              </div>
              <div className="space-y-1">
                {rightColumn.map((entry) => (
                  <ChartRow
                    key={entry.character.id}
                    entry={entry}
                    maxRate={maxRate}
                    onSelect={openCharacter}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 pb-3">
              <div>
                <CardTitle className="text-base">Classement complet</CardTitle>
                <CardDescription>
                  {data.entries.length} personnages utilisés · {data.totalTeams} équipes au total
                </CardDescription>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Rechercher un personnage..."
                  aria-label="Rechercher un personnage"
                  className="h-8 pl-8 text-xs"
                />
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-14 text-center">#</TableHead>
                    <TableHead>Personnage</TableHead>
                    <TableHead className="text-right">Usage</TableHead>
                    <TableHead className="text-right">Équipes</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Victoires</TableHead>
                    <TableHead className="hidden text-right md:table-cell">Combats</TableHead>
                    <TableHead className="hidden text-right md:table-cell">Tournois</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((entry) => (
                    <TableRow
                      key={entry.character.id}
                      onClick={() => openCharacter(entry)}
                      className="cursor-pointer"
                    >
                      <TableCell className="text-center font-mono text-xs font-bold text-orange-300">
                        {entry.rank}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <CharacterPortrait
                            character={entry.character}
                            size="sm"
                            className="h-8 w-8 rounded-md"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{entry.character.name}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {entry.character.base}
                              {entry.character.variant ? ` · ${entry.character.variant}` : ""}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-bold">
                        {formatRate(entry.usageRate)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">{entry.teams}</TableCell>
                      <TableCell className="hidden text-right font-mono text-xs sm:table-cell">
                        {formatRate(entry.winRate)}
                      </TableCell>
                      <TableCell className="hidden text-right font-mono text-xs md:table-cell">
                        {entry.matches}
                      </TableCell>
                      <TableCell className="hidden text-right font-mono text-xs md:table-cell">
                        {entry.tournaments}
                      </TableCell>
                    </TableRow>
                  ))}
                  {filtered.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={7} className="py-8 text-center text-xs text-muted-foreground">
                        Aucun personnage ne correspond à « {search} ».
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
            setHistory([]);
          }
        }}
      >
        {selected && (
          <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
            <DialogHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-300">
                  Rang #{selected.rank} · {data.periodLabel}
                </p>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={goBack}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-orange-300 hover:underline"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Retour à {entriesById.get(history[history.length - 1])?.character.name}
                  </button>
                )}
              </div>
              <DialogTitle className="flex items-center gap-3">
                <CharacterPortrait character={selected.character} size="lg" />
                <span className="leading-tight">{selected.character.name}</span>
              </DialogTitle>
              <DialogDescription>
                {selected.character.group}
                {selected.character.variant ? ` · ${selected.character.variant}` : ""}
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: "Usage", value: formatRate(selected.usageRate) },
                { label: "Équipes", value: String(selected.teams) },
                { label: "Victoires", value: formatRate(selected.winRate) },
                { label: "Combats", value: String(selected.matches) },
                { label: "Tournois", value: String(selected.tournaments) },
                { label: "Joueurs", value: String(selected.players) },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
                  <p className="font-mono text-base font-bold text-foreground">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {selected.teams} équipe{selected.teams > 1 ? "s" : ""} sur {data.totalTeams}{" "}
              enregistrée{data.totalTeams > 1 ? "s" : ""} durant cette période.
            </p>

            <div className="space-y-2 border-t border-border/60 pt-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                  Personnages joués avec lui
                </h4>
                <span className="text-[10px] text-muted-foreground">
                  sur {selected.teams} équipe{selected.teams > 1 ? "s" : ""}
                </span>
              </div>
              {selected.partners.length === 0 ? (
                <p className="text-xs italic text-muted-foreground">
                  Aucun autre personnage renseigné dans les mêmes équipes sur cette période.
                </p>
              ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
                  {selected.partners.map((partner) => (
                    <button
                      key={partner.character.id}
                      type="button"
                      onClick={() => openPartner(partner.character.id)}
                      title={`Voir ${partner.character.name}`}
                      className="flex w-full items-center gap-2.5 rounded-md border border-border/50 bg-muted/20 px-2 py-1.5 text-left transition-colors hover:border-orange-500/50 hover:bg-orange-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                    >
                      <CharacterPortrait
                        character={partner.character}
                        size="sm"
                        className="h-8 w-8 rounded-md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-xs font-semibold">
                            {partner.character.name}
                          </span>
                          <span className="shrink-0 font-mono text-xs font-bold text-orange-300">
                            {formatRate(partner.rate)}
                          </span>
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-border/60">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-orange-400 to-fuchsia-400"
                            style={{ width: `${partner.rate}%` }}
                          />
                        </div>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function ButtonLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="mt-1 inline-flex h-9 items-center rounded-md bg-orange-500 px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-orange-400"
    >
      Voir les tournois
    </Link>
  );
}
