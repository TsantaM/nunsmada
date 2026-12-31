"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { BrandLogo } from "@/components/layout/brand-logo";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth";
import { PLATFORMS, PLATFORM_LABELS } from "@/db/schema/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", password: "", platform: "pc" },
  });

  async function onSubmit(values: RegisterInput) {
    setServerError(null);
    const { error } = await authClient.signUp.email({
      email: `${values.username.toLowerCase()}@players.nunsmada.local`,
      password: values.password,
      name: values.username,
      username: values.username.toLowerCase(),
      displayUsername: values.username,
      platform: values.platform,
    });

    if (error) {
      setServerError(error.message ?? "Inscription impossible.");
      return;
    }

    toast.success("Bienvenue sur NUNSMADA !");
    router.push("/profil");
    router.refresh();
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="items-center text-center">
        <BrandLogo size="lg" className="mb-2" />
        <CardTitle className="text-2xl">Rejoindre l&apos;arène</CardTitle>
        <CardDescription>Pseudo + mot de passe, pas besoin d&apos;email.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Pseudo</Label>
            <Input id="username" placeholder="Sasuke_MG" autoComplete="username" {...register("username")} />
            {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe</Label>
            <Input id="password" type="password" autoComplete="new-password" {...register("password")} />
            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="platform">Plateforme</Label>
            <select
              id="platform"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              {...register("platform")}
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>
              ))}
            </select>
            {errors.platform && <p className="text-xs text-destructive">{errors.platform.message}</p>}
          </div>

          {serverError && <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{serverError}</p>}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Création en cours..." : "Créer mon compte"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Déjà inscrit ? <Link href="/connexion" className="text-orange-400 hover:underline">Se connecter</Link>
        </p>
      </CardContent>
    </Card>
  );
}
