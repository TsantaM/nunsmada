"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { PlayerListField } from "@/components/tournoi/player-list-field";
import { CustomBracketEditor } from "@/components/tournoi/custom-bracket-editor";
import { nextPowerOfTwo } from "@/lib/brackets";
import { POINTS_RULES } from "@/lib/points";
import { getMajorEligibility } from "@/lib/major-eligibility";
import { parsePlayerList } from "@/lib/player-names";
import {
  createTournamentAction,
  updateTournamentAction,
} from "@/lib/actions/tournaments";
import {
  tournamentFormSchema,
  type TournamentFormInput,
} from "@/lib/validations/tournament";
import type { ActionState } from "@/lib/actions/types";
import { TOURNAMENT_FORMATS } from "@/db/schema/shared";
import { FORMAT_LABELS } from "@/components/shared/labels";
import {
  BEST_OF_OPTIONS,
  DEFAULT_FINALS_BEST_OF,
  DEFAULT_REGULAR_BEST_OF,
  bestOfOptionLabel,
  type BestOf,
} from "@/lib/best-of";

const PLATFORM_OPTIONS = [
  { value: "all", label: "Toutes plateformes" },
  { value: "pc", label: "PC" },
  { value: "ps", label: "PlayStation" },
  { value: "xbox", label: "Xbox" },
  { value: "switch", label: "Switch" },
] as const;

const DEFAULT_VALUES: TournamentFormInput = {
  name: "",
  description: "",
  rules: "",
  format: "single_elimination",
  roundRobinRounds: null,
  bestOf: DEFAULT_REGULAR_BEST_OF,
  finalsBestOf: DEFAULT_FINALS_BEST_OF,
  unlimitedParticipants: false,
  maxParticipants: 16,
  platform: "all",
  startDate: new Date(Date.now() + 7 * 86_400_000),
  registrationClosesAt: undefined,
};

function toDateTimeLocal(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type TournamentFormProps = {
  mode: "create" | "edit";
  isAdmin?: boolean;
  tournamentId?: string;
  slug?: string;
  defaults?: {
    name: string;
    description: string | null;
    rules: string | null;
    format: string;
    roundRobinRounds?: number | null;
    bestOf: number;
    finalsBestOf?: number | null;
    unlimitedParticipants?: boolean;
    maxParticipants: number;
    platform: string;
    startDate: Date;
    registrationClosesAt: Date | null;
    isMajor?: boolean;
  };
};

function slotsFromNames(names: string[]): Array<string | null> {
  const size = Math.min(64, nextPowerOfTwo(Math.max(2, names.length)));
  return Array.from({ length: size }, (_, i) => names[i] ?? null);
}

export function TournamentForm({
  mode,
  isAdmin = false,
  tournamentId,
  slug,
  defaults,
}: TournamentFormProps) {
  const router = useRouter();
  const action = mode === "create" ? createTournamentAction : updateTournamentAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {
    ok: false,
    message: "",
  });

  const form = useForm<TournamentFormInput>({
    resolver: zodResolver(tournamentFormSchema),
    defaultValues: defaults
      ? {
          name: defaults.name,
          description: defaults.description ?? "",
          rules: defaults.rules ?? "",
          format: defaults.format as TournamentFormInput["format"],
          roundRobinRounds: defaults.roundRobinRounds ?? null,
          bestOf: ([1, 3, 5].includes(defaults.bestOf)
            ? defaults.bestOf
            : DEFAULT_REGULAR_BEST_OF) as BestOf,
          finalsBestOf: ([1, 3, 5].includes(defaults.finalsBestOf ?? 0)
            ? defaults.finalsBestOf
            : DEFAULT_FINALS_BEST_OF) as BestOf,
          unlimitedParticipants: defaults.unlimitedParticipants ?? false,
          maxParticipants: defaults.maxParticipants,
          platform: defaults.platform as TournamentFormInput["platform"],
          startDate: defaults.startDate,
          registrationClosesAt: defaults.registrationClosesAt ?? undefined,
        }
      : DEFAULT_VALUES,
  });

  const isUnlimited = useWatch({
    control: form.control,
    name: "unlimitedParticipants",
  });
  const format = useWatch({ control: form.control, name: "format" });
  const majorEligible = getMajorEligibility({
    role: isAdmin ? "admin" : "player",
    format,
  }).eligible;
  const [isMajor, setIsMajor] = useState(Boolean(defaults?.isMajor));
  const effectiveMajor = isAdmin && majorEligible && isMajor;
  const [playerList, setPlayerList] = useState("");
  const [customBracket, setCustomBracket] = useState(false);
  const [customSlots, setCustomSlots] = useState<Array<string | null>>([]);
  const [generateNow, setGenerateNow] = useState(true);

  function handlePlayerListChange(next: string) {
    setPlayerList(next);
    if (customBracket && !customSlots.some(Boolean)) {
      setCustomSlots(slotsFromNames(parsePlayerList(next)));
    }
  }

  useEffect(() => {
    if (state.ok && mode === "create" && state.slug) {
      router.push(`/organiser/${state.slug}`);
    }
  }, [state.ok, state.slug, mode, router]);

  return (
    <Form {...form}>
      <form action={formAction} className="space-y-6">
        {tournamentId && <input type="hidden" name="tournamentId" value={tournamentId} />}
        {slug && <input type="hidden" name="slug" value={slug} />}
        {mode === "create" && <input type="hidden" name="playerList" value={playerList} />}
        {isAdmin && (
          <input type="hidden" name="isMajor" value={effectiveMajor ? "true" : ""} />
        )}
        {mode === "create" && customBracket && (
          <>
            <input type="hidden" name="customBracket" value="true" />
            <input type="hidden" name="customSlots" value={JSON.stringify(customSlots)} />
            {generateNow && <input type="hidden" name="generateNow" value="true" />}
          </>
        )}

        {state.message && (
          <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>
        )}

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nom du tournoi</FormLabel>
              <FormControl>
                <Input placeholder="Antananarivo Storm Cup #1" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="Présentez l'événement, le lieu, les rewards..."
                  {...field}
                  value={field.value ?? ""}
                />
              </FormControl>
              <FormDescription>Maximum 500 caractères.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="format"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Format</FormLabel>
                <FormControl>
                  <Select
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      if (!getMajorEligibility({ role: "admin", format: e.target.value }).eligible) {
                        setIsMajor(false);
                      }
                    }}
                  >
                    {TOURNAMENT_FORMATS.map((value) => (
                      <option key={value} value={value}>
                        {FORMAT_LABELS[value]}
                      </option>
                    ))}
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {format === "round_robin" && (
            <FormField
              control={form.control}
              name="roundRobinRounds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de tours</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={255}
                      name={field.name}
                      ref={field.ref}
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(e.target.value === "" ? null : Number(e.target.value))
                      }
                      onBlur={field.onBlur}
                      placeholder="Vide = complet"
                    />
                  </FormControl>
                  <FormDescription>
                    Laisse vide pour que tout le monde affronte chacun (jusqu&apos;à la fin du cycle).
                    Tu pourras réduire ce nombre même après le démarrage.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="bestOf"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Manches — phase normale</FormLabel>
                <FormControl>
                  <Select
                    {...field}
                    value={String(field.value)}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                  >
                    {BEST_OF_OPTIONS.map((value) => (
                      <option key={value} value={value}>
                        {bestOfOptionLabel(value)}
                      </option>
                    ))}
                  </Select>
                </FormControl>
                <FormDescription>Ft2 = premier à 2 manches gagnées.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="finalsBestOf"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Manches — finales</FormLabel>
                <FormControl>
                  <Select
                    {...field}
                    value={String(field.value)}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                  >
                    {BEST_OF_OPTIONS.map((value) => (
                      <option key={value} value={value}>
                        {bestOfOptionLabel(value)}
                      </option>
                    ))}
                  </Select>
                </FormControl>
                <FormDescription>
                  Winners Final, Losers Final et Grande Finale (Ft3 / Ft5).
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="maxParticipants"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Participants max</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={2}
                    max={64}
                    name={field.name}
                    ref={field.ref}
                    disabled={isUnlimited}
                    value={field.value}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    onBlur={field.onBlur}
                  />
                </FormControl>
                <FormDescription>
                  {isUnlimited
                    ? "Aucune limite : les inscriptions restent ouvertes."
                    : "Entre 2 et 64 joueurs."}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="unlimitedParticipants"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start gap-3 rounded-lg border border-border/60 p-3">
                <FormControl>
                  <input
                    id="unlimitedParticipants"
                    type="checkbox"
                    name={field.name}
                    ref={field.ref}
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                    onBlur={field.onBlur}
                    className="mt-0.5 h-4 w-4 accent-orange-500"
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel htmlFor="unlimitedParticipants" className="cursor-pointer">
                    Sans limite de participants
                  </FormLabel>
                  <FormDescription>
                    Retire la limite d&apos;inscrits (utile pour les grands événements).
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="platform"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Plateforme</FormLabel>
                <FormControl>
                  <Select {...field}>
                    {PLATFORM_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date de début</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    {...field}
                    value={toDateTimeLocal(field.value)}
                    onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="registrationClosesAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Clôture des inscriptions (optionnel)</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    {...field}
                    value={toDateTimeLocal(field.value)}
                    onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="rules"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Règlement (optionnel)</FormLabel>
              <FormControl>
                <Textarea
                  rows={6}
                  placeholder="Format des manches, characters interdits, procédure en cas de lag..."
                  {...field}
                  value={field.value ?? ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {isAdmin && (
          <div className="space-y-2 rounded-lg border border-orange-500/30 bg-orange-500/5 p-4">
            {majorEligible ? (
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={isMajor}
                  onChange={(e) => setIsMajor(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-orange-500"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">Événement Major</span>
                    <Badge variant="outline" className="border-orange-500/40 text-[10px] text-orange-300">
                      Administrateur
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Les points de ce tournoi seront comptés et cumulés au total Major de l&apos;année
                    à la fin de l&apos;événement (départ {POINTS_RULES.starting}, Winner ±
                    {Math.abs(POINTS_RULES.winnerWin)} / {POINTS_RULES.winnerLoss}, Loser +
                    {POINTS_RULES.loserWin} / {POINTS_RULES.loserLoss}, bonus 1er +
                    {POINTS_RULES.bonuses[1]} · 2e +{POINTS_RULES.bonuses[2]} · 3e +
                    {POINTS_RULES.bonuses[3]}).
                  </p>
                </div>
              </label>
            ) : (
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Événement Major :</span> passe le
                format en Double Elimination (Winner + Loser) pour pouvoir labelliser ce tournoi.
              </p>
            )}
          </div>
        )}

        {mode === "create" && (
          <div className="space-y-4">
            <PlayerListField
              value={playerList}
              onChange={handlePlayerListChange}
              mode="create"
            />

            {isAdmin && format !== "round_robin" && (
              <div className="space-y-4 rounded-lg border border-orange-500/30 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-orange-400" />
                      <p className="text-sm font-semibold">Tournoi personnalisé</p>
                      <Badge variant="outline" className="border-orange-500/40 text-[10px] text-orange-300">
                        Administrateur
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Crée un tournoi classique et modèle directement les affrontements du bracket,
                      sans passer par le tirage automatique.
                    </p>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={customBracket}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        setCustomBracket(enabled);
                        if (enabled) setCustomSlots(slotsFromNames(parsePlayerList(playerList)));
                      }}
                      className="h-4 w-4 accent-orange-500"
                    />
                    Activer
                  </label>
                </div>

                {customBracket && (
                  <div className="space-y-3">
                    <CustomBracketEditor
                      mode="create"
                      playerList={playerList}
                      initialSlots={customSlots}
                      onSlotsChange={setCustomSlots}
                    />
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={generateNow}
                        onChange={(e) => setGenerateNow(e.target.checked)}
                        className="h-4 w-4 accent-orange-500"
                      />
                      Générer le bracket et démarrer l&apos;événement immédiatement
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
          {mode === "create"
            ? customBracket && generateNow
              ? "Créer et générer le bracket"
              : "Créer le tournoi"
            : "Enregistrer les modifications"}
        </Button>
      </form>
    </Form>
  );
}
