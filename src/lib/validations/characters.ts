import { z } from "zod";
import { isCharacterId } from "@/lib/characters";

export const MAX_CHARACTER_LINEUPS = 10;

const characterIdSchema = z.string().refine(isCharacterId, "Personnage inconnu du roster.");

function uniqueIds(ids: string[]) {
  return new Set(ids).size === ids.length;
}

export const mainsSchema = z.object({
  characterIds: z
    .array(characterIdSchema)
    .min(1, "Choisis au moins 1 personnage.")
    .max(3, "3 personnages maximum pour tes mains.")
    .refine(uniqueIds, "Un même personnage ne peut apparaître qu'une fois."),
});

export const lineupSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Le nom de l'équipe doit contenir au moins 2 caractères.")
    .max(40, "Le nom ne peut pas dépasser 40 caractères."),
  characterIds: z
    .array(characterIdSchema)
    .min(2, "Une équipe nécessite au moins 2 personnages.")
    .max(3, "Une équipe ne peut pas contenir plus de 3 personnages.")
    .refine(uniqueIds, "Un même personnage ne peut apparaître qu'une fois."),
});

export type MainsInput = z.infer<typeof mainsSchema>;
export type LineupInput = z.infer<typeof lineupSchema>;
