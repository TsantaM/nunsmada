"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validations/auth";
import type { ActionState } from "@/lib/actions/types";

export type { ActionState };

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Veuillez corriger les champs.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        // Invalide les autres sessions pour limiter l'impact d'un compte compromis.
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (error) {
    const code = (error as { code?: string; message?: string })?.code ?? "";
    const message = (error as { message?: string })?.message ?? "";
    if (code === "INVALID_PASSWORD" || /invalid password/i.test(message)) {
      return {
        ok: false,
        message: "Mot de passe actuel incorrect.",
        fieldErrors: { currentPassword: ["Mot de passe actuel incorrect."] },
      };
    }
    if (code === "CREDENTIAL_ACCOUNT_NOT_FOUND" || /credential account/i.test(message)) {
      return { ok: false, message: "Ce compte ne possède pas de mot de passe à modifier." };
    }
    return { ok: false, message: "Impossible de modifier le mot de passe." };
  }

  return { ok: true, message: "Mot de passe mis à jour." };
}
