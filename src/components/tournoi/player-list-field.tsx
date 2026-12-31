"use client";

import { useRef, useState, useTransition } from "react";
import { LoaderCircle, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { addPlayersByListAction, resolvePlayerListAction, type ResolvedPreview } from "@/lib/actions/players";
import type { ActionState } from "@/lib/actions/types";

export function PlayerListField({
  value,
  onChange,
  mode,
  slug,
  disabled = false,
  disabledReason,
}: {
  value?: string;
  onChange?: (value: string) => void;
  mode: "create" | "manage";
  slug?: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [internalValue, setInternalValue] = useState("");
  const [preview, setPreview] = useState<ResolvedPreview[]>([]);
  const [state, setState] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const currentValue = value ?? internalValue;

  function emit(next: string) {
    if (onChange) onChange(next);
    else setInternalValue(next);
  }

  function handleChange(next: string) {
    emit(next);
    setState(null);
    if (timer.current) clearTimeout(timer.current);
    const current = ++seq.current;
    timer.current = setTimeout(async () => {
      const resolved = await resolvePlayerListAction(next);
      if (current === seq.current) setPreview(resolved);
    }, 300);
  }

  function submitList() {
    if (!slug) return;
    const formData = new FormData();
    formData.set("slug", slug);
    formData.set("playerList", currentValue);
    startTransition(async () => {
      const result = await addPlayersByListAction(formData);
      setState(result);
      if (result.ok) {
        emit("");
        setPreview([]);
      }
    });
  }

  const accounts = preview.filter((p) => !p.isGuest && !p.skippedOrganizer).length;
  const guests = preview.filter((p) => p.isGuest).length;
  const skipped = preview.filter((p) => p.skippedOrganizer).length;

  return (
    <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-orange-400" />
          <p className="text-sm font-semibold">Inscrire des joueurs par liste</p>
        </div>
        <Badge variant="outline" className="text-[10px]">
          Comptes + invités
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        Colle un pseudo par ligne (virgules acceptées). Les comptes existants sont inscrits sur leur
        profil ; les pseudos inconnus deviennent des participants invités et jouent normalement le
        bracket.
      </p>
      <Textarea
        rows={5}
        value={currentValue}
        disabled={disabled || pending}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={"Kazami\nKirua\nNanadaime\nKing\nShiro\nBot\nPlasma\nCrazy"}
        className="font-mono text-xs"
      />
      {disabledReason && <p className="text-xs text-muted-foreground">{disabledReason}</p>}

      {preview.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>{preview.length} pseudo(s) détecté(s) :</span>
            {accounts > 0 && <Badge variant="outline">{accounts} compte(s)</Badge>}
            {guests > 0 && <Badge variant="outline">{guests} invité(s)</Badge>}
            {skipped > 0 && <Badge variant="outline">{skipped} organisateur(s) ignoré(s)</Badge>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {preview.map((entry, i) => (
              <span
                key={`${entry.name}-${i}`}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs ${
                  entry.skippedOrganizer
                    ? "border-destructive/40 text-destructive"
                    : entry.isGuest
                      ? "border-sky-500/40 bg-sky-500/10 text-sky-300"
                      : "border-orange-500/40 bg-orange-500/10 text-orange-300"
                }`}
              >
                {entry.displayName}
                <span className="text-[10px] opacity-70">
                  {entry.skippedOrganizer
                    ? "organisateur"
                    : entry.isGuest
                      ? "invité"
                      : "compte"}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {state && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}

      {mode === "manage" && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || pending || !currentValue.trim()}
          onClick={submitList}
        >
          {pending ? (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="mr-2 h-4 w-4" />
          )}
          Ajouter ces joueurs
        </Button>
      )}
    </div>
  );
}
