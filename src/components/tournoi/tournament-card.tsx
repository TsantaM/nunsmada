import Link from "next/link";
import { CalendarDays, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/tournoi/status-badge";
import { AdminMajorToggle } from "@/components/tournoi/admin-major-toggle";
import { Badge } from "@/components/ui/badge";
import { PlatformBadge } from "@/components/shared/platform-badge";
import { FORMAT_LABELS, PLATFORM_RESTRICTION_LABELS } from "@/components/shared/labels";
import { formatDate } from "@/lib/utils";
import { formatBestOf } from "@/lib/best-of";
import type { TournamentSummary } from "@/lib/queries/tournaments";
import type { Platform } from "@/db/schema/shared";

export function TournamentCard({
  tournament,
  isAdmin = false,
}: {
  tournament: TournamentSummary;
  isAdmin?: boolean;
}) {
  return (
    <Card className="h-full transition-colors hover:border-orange-500/50">
      <Link href={`/tournois/${tournament.slug}`} className="group block">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tournament.status} />
            {tournament.isMajor && (
              <Badge variant="outline" className="border-orange-500/50 bg-orange-500/10 text-[10px] font-bold uppercase tracking-wider text-orange-300">
                Major
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">
              {FORMAT_LABELS[tournament.format]} · {formatBestOf(tournament.bestOf)}
            </span>
          </div>
          <CardTitle className="text-lg group-hover:text-orange-400">{tournament.name}</CardTitle>
          {tournament.description && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{tournament.description}</p>
          )}
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDate(tournament.startDate)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            {tournament.unlimitedParticipants
              ? `${tournament.participantCount} · illimité`
              : `${tournament.participantCount} / ${tournament.maxParticipants}`}
          </span>
          {tournament.platform === "all" ? (
            <span className="text-xs">{PLATFORM_RESTRICTION_LABELS.all}</span>
          ) : (
            <PlatformBadge platform={tournament.platform as Platform} />
          )}
        </CardContent>
      </Link>
      {isAdmin && (
        <div className="border-t border-border/60 px-6 py-3">
          <AdminMajorToggle
            tournamentId={tournament.id}
            isMajor={tournament.isMajor}
            format={tournament.format}
            status={tournament.status}
            pointsFinalized={Boolean(tournament.majorPointsFinalizedAt)}
            compact
          />
        </div>
      )}
    </Card>
  );
}
