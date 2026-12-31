export function getSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return "";
  return raw.replace(/\/+$/, "");
}

export function getTournamentShareUrl(slug: string) {
  const base = getSiteUrl();
  const path = `/tournois/${encodeURIComponent(slug)}`;
  return base ? `${base}${path}` : path;
}
