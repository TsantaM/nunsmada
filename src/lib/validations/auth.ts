import { z } from "zod";
import { PLATFORMS } from "@/db/schema/shared";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Le pseudo doit contenir au moins 3 caractères.")
  .max(20, "Le pseudo ne peut pas dépasser 20 caractères.")
  .regex(/^[a-zA-Z0-9_.-]+$/, "Le pseudo ne peut contenir que lettres, chiffres, point, tiret et underscore.");

export const passwordSchema = z
  .string()
  .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
  .max(128, "Le mot de passe est trop long.");

export const platformSchema = z.enum(PLATFORMS);

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  platform: platformSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Le pseudo doit contenir au moins 3 caractères.")
    .max(20, "Le pseudo ne peut pas dépasser 20 caractères.")
    .regex(/^[a-zA-Z0-9_.-]+(?: [a-zA-Z0-9_.-]+)*$/, "Pseudo invalide.")
    .transform((value) => value.replace(/\s+/g, "").toLowerCase()),
  password: passwordSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;

/** Pseudo affiché : mêmes caractères que l'inscription, avec espaces simples tolérés. */
export const displayUsernameSchema = z
  .string()
  .trim()
  .min(3, "Le pseudo doit contenir au moins 3 caractères.")
  .max(20, "Le pseudo ne peut pas dépasser 20 caractères.")
  .regex(
    /^[a-zA-Z0-9_.-]+(?: [a-zA-Z0-9_.-]+)*$/,
    "Le pseudo ne peut contenir que lettres, chiffres, point, tiret, underscore et espaces.",
  );

export const profileSchema = z.object({
  displayUsername: displayUsernameSchema,
  platform: platformSchema.optional(),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Saisis ton mot de passe actuel."),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Confirme le nouveau mot de passe."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
