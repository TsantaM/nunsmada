/** Normalisation de base (accents, casse, ponctuation) utilisée pour les noms et diminutifs. */
export function normalizeAlphanumeric(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Retire un éventuel préfixe d'équipe saisi devant un pseudo : « ID | Kazami » → « Kazami ».
 * Tolère aussi le nom complet (« Indomitus | Kazami ») et l'absence d'espaces (« ID|Kazami »).
 */
export function stripTeamPrefix(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^[A-Za-z0-9_.-]{1,32}\s*\|\s*(.+)$/);
  return (match ? match[1] : trimmed).trim();
}

/** Libellé officiel d'un joueur : « Diminutif | Pseudo » ou « Pseudo » sans équipe. */
export function formatPlayerDisplayName(baseName: string, teamTag?: string | null): string {
  const tag = teamTag?.trim();
  return tag ? `${tag} | ${baseName}` : baseName;
}
