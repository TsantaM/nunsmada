"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { updateProfileAction, type ActionState } from "@/lib/actions/profile";
import { PLATFORMS, PLATFORM_LABELS, ROLE_LABELS, type Platform, type Role } from "@/db/schema/shared";
import { normalizeUsername } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const initialState: ActionState = { ok: false, message: "" };

export function ProfileForm({
  displayUsername,
  platform,
  role,
}: {
  displayUsername: string;
  platform: Platform;
  role: Role;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Changer de pseudo {ROLE_LABELS[role].toLowerCase()}</CardTitle>
        <CardDescription>
          Ton pseudo sert à te connecter et à ton profil public :{" "}
          <span className="text-orange-300">
            /joueurs/{normalizeUsername(displayUsername) || "..."}
          </span>
          . Après modification, ton profil public et tes tournois suivent automatiquement.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="displayUsername">Nouveau pseudo</Label>
            <Input
              id="displayUsername"
              name="displayUsername"
              defaultValue={displayUsername}
              minLength={3}
              maxLength={20}
              autoComplete="username"
              required
            />
            <p className="text-xs text-muted-foreground">
              3 à 20 caractères : lettres, chiffres, point, tiret, underscore (espaces simples tolérés).
            </p>
            {state.fieldErrors?.displayUsername && (
              <p className="text-xs text-destructive">{state.fieldErrors.displayUsername[0]}</p>
            )}
          </div>
          {role === "player" && (
            <div className="space-y-2">
              <Label htmlFor="platform">Plateforme</Label>
              <Select id="platform" name="platform" defaultValue={platform}>
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>
                ))}
              </Select>
              {state.fieldErrors?.platform && (
                <p className="text-xs text-destructive">{state.fieldErrors.platform[0]}</p>
              )}
            </div>
          )}
          {state.message && (
            <p className={state.ok ? "text-sm text-emerald-400" : "text-sm text-destructive"}>
              {state.message}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Enregistrement..." : "Enregistrer le pseudo"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
