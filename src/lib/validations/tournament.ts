import { z } from "zod";
import { TOURNAMENT_FORMATS } from "@/db/schema/shared";
import { MAX_ROUND_ROBIN_ROUNDS } from "@/lib/round-robin";

const PLATFORM_FILTER = ["all", "pc", "ps", "xbox", "switch"] as const;

const bestOfSchema = z.coerce
  .number()
  .int()
  .refine((v) => v === 1 || v === 3 || v === 5, "Choisis BO1, BO3 ou BO5.");

const optionalDate = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? undefined : value),
  z.coerce.date().optional(),
);

export const tournamentBaseSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Le nom doit contenir au moins 3 caractères.")
      .max(80, "Le nom ne peut pas dépasser 80 caractères."),
    description: z.string().trim().max(500, "Description trop longue.").optional().default(""),
    rules: z.string().trim().max(5000, "Règlement trop long.").optional().default(""),
    format: z.enum(TOURNAMENT_FORMATS),
    roundRobinRounds: z
      .union([z.number(), z.string()])
      .nullish()
      .transform((value) => {
        if (value === null || value === undefined || value === "") return null;
        const num = Number(value);
        return Number.isInteger(num) ? num : NaN;
      })
      .refine((v) => v === null || (v >= 1 && v <= MAX_ROUND_ROBIN_ROUNDS), {
        message: `Choisis entre 1 et ${MAX_ROUND_ROBIN_ROUNDS} tours, ou laisse vide pour un Round Robin complet.`,
      }),
    bestOf: bestOfSchema,
    finalsBestOf: bestOfSchema.default(5),
    unlimitedParticipants: z.boolean().default(false),
    isMajor: z.boolean().default(false),
    maxParticipants: z.coerce
      .number()
      .int("Nombre entier requis.")
      .min(2, "Au moins 2 participants.")
      .max(64, "64 participants maximum."),
    platform: z.enum(PLATFORM_FILTER),
    startDate: z.coerce.date().refine(
      (date) => date.getTime() > Date.now() - 86_400_000,
      "La date de l'événement ne peut pas être dans le passé.",
    ),
    registrationClosesAt: optionalDate,
  })
  .refine(
    (data) =>
      !data.registrationClosesAt ||
      data.registrationClosesAt.getTime() < data.startDate.getTime(),
    {
      message: "La clôture des inscriptions doit précéder le début du tournoi.",
      path: ["registrationClosesAt"],
    },
  );

export const tournamentFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Le nom doit contenir au moins 3 caractères.")
      .max(80, "Le nom ne peut pas dépasser 80 caractères."),
    description: z.string().trim().max(500, "Description trop longue."),
    rules: z.string().trim().max(5000, "Règlement trop long."),
    format: z.enum(TOURNAMENT_FORMATS),
    roundRobinRounds: z.number().int("Nombre entier requis.").min(1, "Au moins 1 tour.").max(MAX_ROUND_ROBIN_ROUNDS, `${MAX_ROUND_ROBIN_ROUNDS} tours maximum.`).nullable(),
    bestOf: z.union([z.literal(1), z.literal(3), z.literal(5)]),
    finalsBestOf: z.union([z.literal(1), z.literal(3), z.literal(5)]),
    unlimitedParticipants: z.boolean(),
    maxParticipants: z
      .number()
      .int("Nombre entier requis.")
      .min(2, "Au moins 2 participants.")
      .max(64, "64 participants maximum."),
    platform: z.enum(PLATFORM_FILTER),
    startDate: z.date().refine(
      (date) => date.getTime() > Date.now() - 86_400_000,
      "La date de l'événement ne peut pas être dans le passé.",
    ),
    registrationClosesAt: z.date().optional(),
  })
  .refine(
    (data) =>
      !data.registrationClosesAt ||
      data.registrationClosesAt.getTime() < data.startDate.getTime(),
    {
      message: "La clôture des inscriptions doit précéder le début du tournoi.",
      path: ["registrationClosesAt"],
    },
  );
export type TournamentFormInput = z.infer<typeof tournamentFormSchema>;

export const createTournamentSchema = tournamentBaseSchema;
export type CreateTournamentInput = z.infer<typeof createTournamentSchema>;

export const updateTournamentSchema = tournamentBaseSchema.extend({
  status: z.enum(["open", "cancelled"]).optional(),
});
export type UpdateTournamentInput = z.infer<typeof updateTournamentSchema>;

export const tournamentFiltersSchema = z.object({
  status: z.enum(["all", "open", "in_progress", "completed"]).optional().default("all"),
  format: z
    .enum(["all", "single_elimination", "double_elimination", "round_robin"])
    .optional()
    .default("all"),
  platform: z.enum(PLATFORM_FILTER).optional().default("all"),
});
export type TournamentFilters = z.infer<typeof tournamentFiltersSchema>;
