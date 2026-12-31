import { z } from "zod";

export const teamNameSchema = z
  .string()
  .trim()
  .min(2, "Le nom complet doit contenir au moins 2 caractères.")
  .max(40, "Le nom complet ne peut pas dépasser 40 caractères.");

export const teamTagSchema = z
  .string()
  .trim()
  .min(2, "Le diminutif doit contenir au moins 2 caractères.")
  .max(8, "Le diminutif ne peut pas dépasser 8 caractères.")
  .regex(/^[a-zA-Z0-9_.-]+$/, "Le diminutif ne peut contenir que lettres, chiffres, point, tiret et underscore.")
  .transform((value) => value.toUpperCase());

export const createTeamSchema = z.object({
  name: teamNameSchema,
  tag: teamTagSchema,
});

export type CreateTeamInput = z.infer<typeof createTeamSchema>;

export const addTeamMembersSchema = z.object({
  playerList: z
    .string()
    .trim()
    .min(1, "Saisis au moins un pseudo.")
    .max(2000, "La liste est trop longue."),
});

export type AddTeamMembersInput = z.infer<typeof addTeamMembersSchema>;
