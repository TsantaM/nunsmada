import { io } from "next/cache";
import { asc, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatPlayerDisplayName } from "@/lib/team-names";

export type TeamMember = {
  userId: string;
  username: string;
  pseudo: string;
  displayName: string;
};

export type TeamSummary = {
  id: string;
  slug: string;
  name: string;
  tag: string;
  members: TeamMember[];
};

async function getMembersByTeam(): Promise<Map<string, TeamMember[]>> {
  const rows = await db
    .select({
      teamId: schema.user.teamId,
      userId: schema.user.id,
      username: schema.user.username,
      displayUsername: schema.user.displayUsername,
      name: schema.user.name,
      teamTag: schema.user.teamTag,
    })
    .from(schema.user)
    .where(isNotNull(schema.user.teamId))
    .orderBy(asc(schema.user.displayUsername));

  const map = new Map<string, TeamMember[]>();
  for (const r of rows) {
    if (!r.teamId || !r.username) continue;
    const pseudo = r.displayUsername ?? r.name;
    const list = map.get(r.teamId) ?? [];
    list.push({
      userId: r.userId,
      username: r.username,
      pseudo,
      displayName: formatPlayerDisplayName(pseudo, r.teamTag),
    });
    map.set(r.teamId, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.pseudo.localeCompare(b.pseudo, "fr"));
  }
  return map;
}

export async function getTeamsDirectory(): Promise<TeamSummary[]> {
  await io();
  const [teams, byTeam] = await Promise.all([db.select().from(schema.teams), getMembersByTeam()]);
  return teams
    .map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      tag: t.tag,
      members: byTeam.get(t.id) ?? [],
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

export async function getTeamBySlug(slug: string): Promise<TeamSummary | null> {
  await io();
  const [team] = await db
    .select()
    .from(schema.teams)
    .where(eq(schema.teams.slug, slug))
    .limit(1);
  if (!team) return null;
  const byTeam = await getMembersByTeam();
  return {
    id: team.id,
    slug: team.slug,
    name: team.name,
    tag: team.tag,
    members: byTeam.get(team.id) ?? [],
  };
}

export async function getMyTeam(userId: string): Promise<TeamSummary | null> {
  await io();
  const [row] = await db
    .select({ teamId: schema.user.teamId })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .limit(1);
  if (!row?.teamId) return null;
  const [team] = await db
    .select()
    .from(schema.teams)
    .where(eq(schema.teams.id, row.teamId))
    .limit(1);
  if (!team) return null;
  const byTeam = await getMembersByTeam();
  return {
    id: team.id,
    slug: team.slug,
    name: team.name,
    tag: team.tag,
    members: byTeam.get(team.id) ?? [],
  };
}
