"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, LogIn, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { PLATFORMS, PLATFORM_LABELS } from "@/db/schema/shared";
import {
  registerToTournamentAction,
  unregisterFromTournamentAction,
} from "@/lib/actions/tournaments";
import type { ActionState } from "@/lib/actions/types";
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from "@/lib/validations/auth";

type AuthMode = "login" | "register";

export function RegistrationButton({
  tournamentId,
  isLoggedIn,
  isRegistered,
  canRegister,
  disabledReason,
}: {
  tournamentId: string;
  isLoggedIn: boolean;
  isRegistered: boolean;
  canRegister: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [message, setMessage] = useState<ActionState | null>(null);
  const [pending, startTransition] = useTransition();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [autoRegistering, setAutoRegistering] = useState(false);

  useEffect(() => {
    if (message?.ok) router.refresh();
  }, [message, router]);

  async function handleAuthSuccess() {
    setAutoRegistering(true);
    try {
      const result = await registerToTournamentAction(tournamentId);
      setAuthOpen(false);
      if (result.ok) {
        toast.success(result.message || "Inscription confirmée !");
      } else {
        // Connexion réussie, mais l'inscription auto n'a pas abouti (tournoi fermé/complet, plateforme, rôle, etc.).
        toast.error(result.message || "Connecté, mais l'inscription automatique a échoué.");
      }
    } finally {
      setAutoRegistering(false);
      router.refresh();
    }
  }

  if (!isLoggedIn) {
    return (
      <>
        <Button className="w-full sm:w-auto" onClick={() => setAuthOpen(true)}>
          <LogIn className="mr-2 h-4 w-4" />
          Se connecter pour s&apos;inscrire
        </Button>

        <Dialog open={authOpen} onOpenChange={(open) => !autoRegistering && setAuthOpen(open)}>
          <DialogContent className="max-w-md">
            <DialogHeader className="items-center text-center">
              <BrandLogo size="sm" className="mb-1" />
              <DialogTitle>
                {authMode === "login" ? "Connexion requise" : "Créer un compte"}
              </DialogTitle>
              <DialogDescription>
                {authMode === "login"
                  ? "Connecte-toi : ton inscription au tournoi sera faite automatiquement."
                  : "Crée ton compte : ton inscription au tournoi sera faite automatiquement."}
              </DialogDescription>
            </DialogHeader>

            {autoRegistering ? (
              <div className="flex items-center gap-3 rounded-md border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
                <LoaderCircle className="h-4 w-4 animate-spin text-orange-400" />
                Inscription au tournoi en cours...
              </div>
            ) : authMode === "login" ? (
              <InlineLoginForm
                onSuccess={handleAuthSuccess}
                onSwitch={() => setAuthMode("register")}
              />
            ) : (
              <InlineRegisterForm
                onSuccess={handleAuthSuccess}
                onSwitch={() => setAuthMode("login")}
              />
            )}

            <p className="text-xs text-muted-foreground">
              Besoin de la page complète ?{" "}
              <a
                href={`/connexion?next=${encodeURIComponent(pathname || "/tournois")}`}
                className="text-orange-400 hover:underline"
              >
                Ouvrir la connexion
              </a>
            </p>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  if (isRegistered) {
    return (
      <div className="space-y-2">
        {message && <Alert variant={message.ok ? "success" : "error"}>{message.message}</Alert>}
        <Button
          variant="outline"
          disabled={!canRegister || pending}
          onClick={() =>
            startTransition(async () => {
              const result = await unregisterFromTournamentAction(tournamentId);
              setMessage(result);
            })
          }
        >
          {pending ? (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <UserMinus className="mr-2 h-4 w-4" />
          )}
          Se désinscrire
        </Button>
        {disabledReason && <p className="text-xs text-muted-foreground">{disabledReason}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {message && <Alert variant={message.ok ? "success" : "error"}>{message.message}</Alert>}
      <Button
        disabled={!canRegister || pending}
        onClick={() =>
          startTransition(async () => {
            const result = await registerToTournamentAction(tournamentId);
            setMessage(result);
          })
        }
        className="w-full sm:w-auto"
      >
        {pending ? (
          <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <UserPlus className="mr-2 h-4 w-4" />
        )}
        S&apos;inscrire au tournoi
      </Button>
      {disabledReason && <p className="text-xs text-muted-foreground">{disabledReason}</p>}
    </div>
  );
}

function InlineLoginForm({
  onSuccess,
  onSwitch,
}: {
  onSuccess: () => void;
  onSwitch: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const { error } = await authClient.signIn.username({
      username: values.username,
      password: values.password,
    });

    if (error) {
      setServerError(error.message ?? "Identifiants invalides.");
      return;
    }

    toast.success("Connexion réussie.");
    onSuccess();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-username">Pseudo</Label>
        <Input id="login-username" autoComplete="username" {...register("username")} />
        {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="login-password">Mot de passe</Label>
        <Input id="login-password" type="password" autoComplete="current-password" {...register("password")} />
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
      </div>
      {serverError && <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{serverError}</p>}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Connexion..." : "Se connecter"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <button type="button" className="text-orange-400 hover:underline" onClick={onSwitch}>
          Créer un compte
        </button>
      </p>
    </form>
  );
}

function InlineRegisterForm({
  onSuccess,
  onSwitch,
}: {
  onSuccess: () => void;
  onSwitch: () => void;
}) {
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

    toast.success("Compte créé, bienvenue sur NUNSMADA !");
    onSuccess();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="register-username">Pseudo</Label>
        <Input id="register-username" placeholder="Sasuke_MG" autoComplete="username" {...register("username")} />
        {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="register-password">Mot de passe</Label>
        <Input id="register-password" type="password" autoComplete="new-password" {...register("password")} />
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="register-platform">Plateforme</Label>
        <select
          id="register-platform"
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
      <p className="text-center text-sm text-muted-foreground">
        Déjà inscrit ?{" "}
        <button type="button" className="text-orange-400 hover:underline" onClick={onSwitch}>
          Se connecter
        </button>
      </p>
    </form>
  );
}
