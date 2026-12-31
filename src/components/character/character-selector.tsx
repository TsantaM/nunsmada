"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import {
  CHARACTER_SECTIONS,
  CHARACTER_GROUPS,
  CHARACTERS,
  characterMatchesQuery,
  getCharacter,
  type Character,
  type CharacterGroup,
} from "@/lib/characters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CharacterPortrait } from "@/components/character/character-portrait";
import { cn } from "@/lib/utils";

export function CharacterSelector({
  selectedIds,
  onChange,
  min,
  max,
  slotLabels,
  idPrefix = "character-selector",
  excludedIds = [],
  disabled = false,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  min: number;
  max: number;
  slotLabels?: string[];
  idPrefix?: string;
  excludedIds?: string[];
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<CharacterGroup | "Tous">("Tous");
  const [section, setSection] = useState<string>("Toutes");

  const labels = slotLabels ?? Array.from({ length: max }, (_, i) => `Perso ${i + 1}`);
  const selected = selectedIds.map((id) => getCharacter(id)).filter((c): c is Character => Boolean(c));
  const full = selected.length >= max;

  const filtered = useMemo(() => {
    return CHARACTERS.filter((character) => {
      if (group !== "Tous" && character.group !== group) return false;
      if (section !== "Toutes" && character.section !== section) return false;
      return characterMatchesQuery(character, query);
    });
  }, [query, group, section]);

  const bySection = useMemo(() => {
    const map = new Map<string, Character[]>();
    for (const character of filtered) {
      const list = map.get(character.section) ?? [];
      list.push(character);
      map.set(character.section, list);
    }
    return CHARACTER_SECTIONS.filter((s) => map.has(s)).map((s) => ({
      section: s,
      characters: map.get(s) ?? [],
    }));
  }, [filtered]);

  function toggle(character: Character) {
    if (disabled || excludedIds.includes(character.id)) return;
    const index = selectedIds.indexOf(character.id);
    if (index >= 0) {
      onChange(selectedIds.filter((id) => id !== character.id));
      return;
    }
    if (max === 1) {
      onChange([character.id]);
      return;
    }
    if (full) return;
    onChange([...selectedIds, character.id]);
  }

  function removeAt(index: number) {
    if (disabled) return;
    onChange(selectedIds.filter((_, i) => i !== index));
  }

  function move(index: number, direction: -1 | 1) {
    if (disabled) return;
    const target = index + direction;
    if (target < 0 || target >= selectedIds.length) return;
    const next = [...selectedIds];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-sm font-semibold">
          Personnages <span className="font-normal text-muted-foreground">({selected.length}/{max})</span>
        </Label>
        <p className="text-xs text-muted-foreground">
          {selected.length < min
            ? `Minimum ${min} personnage${min > 1 ? "s" : ""} requis`
            : full
              ? "Sélection complète"
              : `Jusqu'à ${max} personnage${max > 1 ? "s" : ""}`}
        </p>
      </div>

      {/* Emplacements ordonnés (façon fiche joueur Smash Bros) */}
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: max }, (_, index) => {
          const character = selected[index];
          return (
            <div
              key={labels[index] ?? index}
              className={cn(
                "relative flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center",
                character
                  ? "border-orange-500/40 bg-orange-500/5"
                  : "border-dashed border-border bg-muted/20",
              )}
            >
              <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {labels[index] ?? `Perso ${index + 1}`}
              </span>
              {character ? (
                <>
                  <CharacterPortrait character={character} size="md" />
                  <p className="w-full truncate text-[11px] font-medium" title={character.name}>
                    {character.base}
                  </p>
                  <p className="w-full truncate text-[10px] text-muted-foreground" title={character.variant ?? ""}>
                    {character.variant ?? "—"}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Déplacer ${character.name} à gauche`}
                      disabled={disabled || index === 0}
                      onClick={() => move(index, -1)}
                      className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Retirer ${character.name}`}
                      disabled={disabled}
                      onClick={() => removeAt(index)}
                      className="rounded p-1 text-destructive hover:bg-destructive/10 disabled:opacity-30"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Déplacer ${character.name} à droite`}
                      disabled={disabled || index === selected.length - 1}
                      onClick={() => move(index, 1)}
                      className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex h-[86px] flex-col items-center justify-center text-muted-foreground/60">
                  <span className="text-2xl font-light">+</span>
                  <span className="text-[10px]">
                    {index < min ? "Obligatoire" : "Optionnel"}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Recherche & filtres */}
      <div className="space-y-2 rounded-lg border border-border/70 bg-muted/20 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={`${idPrefix}-search`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={disabled}
            placeholder={`Rechercher parmi ${CHARACTERS.length} personnages...`}
            className="h-9 pl-8 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["Tous", ...CHARACTER_GROUPS] as const).map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={group === item ? "default" : "outline"}
              disabled={disabled}
              onClick={() => {
                setGroup(item);
                setSection("Toutes");
              }}
              className="h-7 px-2.5 text-xs"
            >
              {item}
            </Button>
          ))}
          <select
            aria-label="Filtrer par catégorie"
            value={section}
            disabled={disabled}
            onChange={(e) => setSection(e.target.value)}
            className="ml-auto h-7 max-w-[13rem] rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="Toutes">Toutes les catégories</option>
            {CHARACTER_SECTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <p className="text-[11px] text-muted-foreground">
          {filtered.length} personnage{filtered.length > 1 ? "s" : ""} affiché{filtered.length > 1 ? "s" : ""} ·
          Les portraits s&apos;afficheront automatiquement une fois les images ajoutées.
          {excludedIds.length > 0 && " · Ceux déjà pris dans un autre emplacement sont désactivés."}
        </p>

        <div className="max-h-72 space-y-3 overflow-y-auto rounded-md border border-border/60 bg-background/60 p-2">
          {bySection.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aucun personnage trouvé.</p>
          ) : (
            bySection.map(({ section: name, characters }) => (
              <div key={name} className="space-y-1.5">
                <p className="px-1 text-[11px] font-semibold tracking-wide text-orange-300/80 uppercase">
                  {name}
                </p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {characters.map((character) => {
                    const slot = selectedIds.indexOf(character.id);
                    const isSelected = slot >= 0;
                    const isExcluded = excludedIds.includes(character.id);
                    return (
                      <button
                        key={character.id}
                        type="button"
                        title={isExcluded ? "Déjà choisi dans un autre emplacement" : undefined}
                        disabled={disabled || isExcluded || (!isSelected && full && max > 1)}
                        aria-pressed={isSelected}
                        onClick={() => toggle(character)}
                        className={cn(
                          "flex items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors",
                          isSelected
                            ? "border-orange-500/60 bg-orange-500/10"
                            : "border-border/70 bg-card hover:border-orange-500/40 hover:bg-accent/60",
                          "disabled:cursor-not-allowed disabled:opacity-40",
                        )}
                      >
                        <CharacterPortrait character={character} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold">{character.base}</span>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {character.variant ?? character.group}
                          </span>
                        </span>
                        {isSelected && (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-500 text-[10px] font-bold text-primary-foreground">
                            {slot + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
