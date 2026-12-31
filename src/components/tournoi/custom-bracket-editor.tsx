"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Save, Shuffle, SlidersHorizontal, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { nextPowerOfTwo } from "@/lib/brackets";
import { parsePlayerList } from "@/lib/player-names";
import { saveCustomBracketSlotsAction } from "@/lib/actions/brackets";
import type { ActionState } from "@/lib/actions/types";

type Option = { key: string; displayName: string };

function padSlots(slots: Array<string | null>, size: number): Array<string | null> {
  return Array.from({ length: size }, (_, i) => slots[i] ?? null);
}

export function CustomBracketEditor({
  mode,
  playerList = "",
  options = [],
  initialSlots = [],
  onSlotsChange,
  slug,
  disabled = false,
}: {
  mode: "create" | "manage";
  playerList?: string;
  options?: Option[];
  initialSlots?: Array<string | null>;
  onSlotsChange?: (slots: Array<string | null>) => void;
  slug?: string;
  disabled?: boolean;
}) {
  const names = parsePlayerList(playerList);
  const choices: Option[] = mode === "create"
    ? names.map((name) => ({ key: name, displayName: name }))
    : options;
  const count = mode === "create"
    ? Math.max(names.length, initialSlots.filter(Boolean).length)
    : options.length;
  const size = Math.min(64, nextPowerOfTwo(Math.max(2, count)));

  const [managedSlots, setManagedSlots] = useState<Array<string | null>>(() =>
    padSlots(initialSlots, size),
  );
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();

  const activeSlots =
    mode === "manage" ? padSlots(managedSlots, size) : padSlots(initialSlots, size);
  const activeUsed = new Set(activeSlots.filter(Boolean));
  const filled = activeSlots.filter(Boolean).length;

  function commit(next: Array<string | null>) {
    if (mode === "manage") setManagedSlots(padSlots(next, size));
    else onSlotsChange?.(padSlots(next, size));
  }

  function update(idx: number, value: string) {
    const next = [...activeSlots];
    next[idx] = value || null;
    commit(next);
  }

  function fillFromList() {
    commit(choices.map((c) => c.key));
  }

  function shuffleSlots() {
    const next = [...activeSlots];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    commit(next);
  }

  function reverseSlots() {
    commit([...activeSlots].reverse());
  }

  function clearSlots() {
    commit(Array<string | null>(size).fill(null));
  }

  function save() {
    if (!slug) return;
    const formData = new FormData();
    formData.set("slug", slug);
    formData.set("slots", JSON.stringify(activeSlots));
    startTransition(async () => {
      const result = await saveCustomBracketSlotsAction(formData);
      setState(result);
    });
  }

  const matchCount = size / 2;

  return (
    <div className="space-y-4 rounded-lg border border-orange-500/40 bg-orange-500/5 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-orange-400" />
            <p className="text-sm font-semibold text-orange-200">Modélisation du bracket</p>
            <Badge variant="outline" className="border-orange-500/40 text-[10px] text-orange-300">
              Mode nunsmada
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Choisis l&apos;adversaire de chaque case du premier tour (ou laisse un BYE). Les tours
            suivants, Winner/Loser et la Grande Finale se propagent automatiquement.
          </p>
        </div>
        <Badge variant="outline" className="text-xs">
          {filled} / {size} cases
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={fillFromList}
          disabled={disabled || pending || choices.length === 0}
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Remplir depuis la liste
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={shuffleSlots}
          disabled={disabled || pending}
        >
          <Shuffle className="mr-1.5 h-3.5 w-3.5" />
          Mélanger
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={reverseSlots}
          disabled={disabled || pending}
        >
          Inverser
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={clearSlots}
          disabled={disabled || pending}
        >
          Vider
        </Button>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Round 1 · {matchCount} match{matchCount > 1 ? "es" : ""}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: matchCount }, (_, i) => (
            <div key={i} className="rounded border border-border/70 bg-card/70 p-2.5">
              <p className="mb-2 text-[10px] font-medium text-muted-foreground">Match {i + 1}</p>
              <div className="space-y-1.5">
                {[0, 1].map((slotIdx) => {
                  const idx = 2 * i + slotIdx;
                  return (
                    <Select
                      key={idx}
                      aria-label={`Case ${idx + 1}`}
                      value={activeSlots[idx] ?? ""}
                      disabled={disabled || pending}
                      onChange={(e) => update(idx, e.target.value)}
                      className="h-8 text-xs"
                    >
                      <option value="">BYE / vide</option>
                      {choices.map((c) => (
                        <option
                          key={c.key}
                          value={c.key}
                          disabled={activeUsed.has(c.key) && activeSlots[idx] !== c.key}
                        >
                          {c.displayName}
                        </option>
                      ))}
                    </Select>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}

      {mode === "manage" && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || pending}
          onClick={save}
        >
          {pending ? (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Enregistrer le placement
        </Button>
      )}
    </div>
  );
}
